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
    studyStartTime: 0,
    studyInterval: null
  },

  onLoad: function (options) {
    this.setData({
      isReviewMode: options.mode === 'review'
    })
    this.loadWords()
    this.startStudyTimer()
  },

  onShow: function () {
    if (!this.data.studyStartTime) {
      this.startStudyTimer()
    }
  },

  onHide: function () {
    this.saveStudyTime()
  },

  onUnload: function () {
    this.saveStudyTime()
    this.stopStudyInterval()
    if (this.innerAudioContext) {
      this.innerAudioContext.stop()
      this.innerAudioContext.destroy()
      this.innerAudioContext = null
    }
  },

  startStudyTimer: function () {
    this.setData({
      studyStartTime: Date.now()
    })
    
    this.studyInterval = setInterval(() => {
      this.saveStudyTime()
    }, 10000)
  },

  stopStudyInterval: function () {
    if (this.studyInterval) {
      clearInterval(this.studyInterval)
      this.studyInterval = null
    }
  },

  saveStudyTime: function () {
    if (this.data.studyStartTime && !this.data.studyCompleted) {
      const duration = Math.floor((Date.now() - this.data.studyStartTime) / 1000)
      if (duration > 0) {
        app.updateTodayStudy('time', duration)
        this.setData({
          studyStartTime: Date.now()
        })
      }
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
    if (!word || !word.word) {
      wx.showToast({
        title: '没有可播放的单词',
        icon: 'none'
      })
      return
    }

    if (this.isPlaying) {
      return
    }

    this.isPlaying = true
    wx.showLoading({
      title: '加载中...',
      mask: false
    })

    if (this.innerAudioContext) {
      this.innerAudioContext.stop()
      this.innerAudioContext.destroy()
      this.innerAudioContext = null
    }

    this.innerAudioContext = wx.createInnerAudioContext()
    this.playbackAttempted = false
    
    this.innerAudioContext.onPlay(() => {
      wx.hideLoading()
      this.isPlaying = true
    })

    this.innerAudioContext.onCanplay(() => {
      wx.hideLoading()
      if (!this.playbackAttempted) {
        this.playbackAttempted = true
        this.innerAudioContext.play()
      }
    })

    this.innerAudioContext.onError((res) => {
      wx.hideLoading()
      this.isPlaying = false
      console.error('音频播放错误:', res)
      console.log('尝试备用发音源...')
      
      this.tryAlternativePronunciation(word.word)
    })

    this.innerAudioContext.onEnded(() => {
      this.isPlaying = false
      if (this.innerAudioContext) {
        this.innerAudioContext.destroy()
        this.innerAudioContext = null
      }
    })

    this.innerAudioContext.onStop(() => {
      this.isPlaying = false
      if (this.innerAudioContext) {
        this.innerAudioContext.destroy()
        this.innerAudioContext = null
      }
    })

    this.innerAudioContext.src = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word.word)}&type=2`
  },

  tryAlternativePronunciation: function (wordText) {
    const alternativeSources = [
      `https://api.dictionaryapi.dev/media/pronunciations/en/${wordText.toLowerCase()}-us.mp3`,
      `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${wordText.toLowerCase()}--_us_1.mp3`
    ]
    
    let triedCount = 0
    const tryNextSource = () => {
      if (triedCount >= alternativeSources.length) {
        wx.showToast({
          title: '请在开发者工具中开启"不校验合法域名"',
          icon: 'none',
          duration: 3000
        })
        return
      }

      if (this.innerAudioContext) {
        this.innerAudioContext.destroy()
        this.innerAudioContext = null
      }

      this.innerAudioContext = wx.createInnerAudioContext()
      this.alternativePlaybackAttempted = false
      
      this.innerAudioContext.onCanplay(() => {
        if (!this.alternativePlaybackAttempted) {
          this.alternativePlaybackAttempted = true
          this.innerAudioContext.play()
        }
      })

      this.innerAudioContext.onPlay(() => {
        this.isPlaying = true
      })

      this.innerAudioContext.onError(() => {
        triedCount++
        tryNextSource()
      })

      this.innerAudioContext.onEnded(() => {
        this.isPlaying = false
        if (this.innerAudioContext) {
          this.innerAudioContext.destroy()
          this.innerAudioContext = null
        }
      })

      this.innerAudioContext.onStop(() => {
        this.isPlaying = false
      })

      this.innerAudioContext.src = alternativeSources[triedCount]
    }

    tryNextSource()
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
      this.saveStudyTime()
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
    this.saveStudyTime()
    this.setData({
      studyCompleted: false,
      studiedCount: 0,
      masteredCount: 0
    })
    this.loadWords()
    this.startStudyTimer()
  },

  goBack: function () {
    this.saveStudyTime()
    this.stopStudyInterval()
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})
