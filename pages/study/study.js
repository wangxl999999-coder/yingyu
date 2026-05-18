const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    currentWord: null,
    currentIndex: 0,
    totalWords: 0,
    showBack: false,
    isReviewMode: false,
    studyCompleted: false,
    studiedCount: 0,
    masteredCount: 0,
    words: [],
    studyStartTime: 0
  },

  onLoad: function (options) {
    this.setData({
      isReviewMode: options.mode === 'review'
    })
    this.loadWords()
    this.startStudyTimer()
  },

  onUnload: function () {
    this.endStudyTimer()
  },

  startStudyTimer: function () {
    this.setData({
      studyStartTime: Date.now()
    })
  },

  endStudyTimer: function () {
    if (this.data.studyStartTime) {
      const duration = Math.floor((Date.now() - this.data.studyStartTime) / 1000)
      app.updateTodayStudy('time', duration)
    }
  },

  loadWords: function () {
    const vocabulary = util.getCurrentVocabulary()
    const studyPlan = util.getStudyPlan()
    
    let words = []
    if (this.data.isReviewMode) {
      words = util.getWordsForReview(vocabulary, studyPlan.dailyReviewWords)
    } else {
      words = util.getNewWords(vocabulary, studyPlan.dailyNewWords)
    }

    if (words.length === 0) {
      this.setData({
        studyCompleted: true
      })
      return
    }

    this.setData({
      words: words,
      totalWords: words.length,
      currentWord: words[0],
      currentIndex: 0,
      showBack: false
    })
  },

  flipCard: function () {
    this.setData({
      showBack: !this.data.showBack
    })
  },

  playPronunciation: function () {
    const word = this.data.currentWord
    if (!word) return

    wx.showLoading({
      title: '播放中...',
      mask: true
    })

    const innerAudioContext = wx.createInnerAudioContext()
    innerAudioContext.src = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word.word)}&type=2`
    
    innerAudioContext.onPlay(() => {
      wx.hideLoading()
    })

    innerAudioContext.onError(() => {
      wx.hideLoading()
      wx.showToast({
        title: '播放失败',
        icon: 'none'
      })
    })

    innerAudioContext.onEnded(() => {
      innerAudioContext.destroy()
    })

    innerAudioContext.play()
  },

  getLevelName: function (level) {
    const levelInfo = util.EBBINGHAUS_INTERVALS.find(l => l.level === level)
    return levelInfo ? levelInfo.name : '新单词'
  },

  markWord: function (e) {
    const quality = parseInt(e.currentTarget.dataset.quality)
    const currentWord = this.data.currentWord
    const vocabulary = util.getCurrentVocabulary()

    const processedWord = util.processWordResult(currentWord, quality)
    util.saveWordProgress(vocabulary, processedWord)

    if (quality >= 2) {
      app.updateTodayStudy(this.data.isReviewMode ? 'review' : 'new', 1)
      app.updateUserStats('studied', 1)
      
      if (processedWord.isMastered && !currentWord.isMastered) {
        app.updateTodayStudy('mastered', 1)
        app.updateUserStats('mastered', 1)
        this.setData({
          masteredCount: this.data.masteredCount + 1
        })
      }
    }

    this.setData({
      studiedCount: this.data.studiedCount + 1
    })

    this.nextWord()
  },

  nextWord: function () {
    const nextIndex = this.data.currentIndex + 1
    
    if (nextIndex >= this.data.words.length) {
      this.setData({
        studyCompleted: true,
        currentWord: null
      })
      return
    }

    this.setData({
      currentIndex: nextIndex,
      currentWord: this.data.words[nextIndex],
      showBack: false,
      progressPercent: ((nextIndex + 1) / this.data.words.length * 100).toFixed(1)
    })
  },

  continueStudy: function () {
    this.setData({
      studyCompleted: false,
      studiedCount: 0,
      masteredCount: 0
    })
    this.loadWords()
    this.startStudyTimer()
  },

  goBack: function () {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})
