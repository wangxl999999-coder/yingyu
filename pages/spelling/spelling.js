const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    words: [],
    currentWord: null,
    currentIndex: 0,
    totalWords: 10,
    userInput: '',
    showHint: false,
    showFeedback: false,
    isCorrect: false,
    correctCount: 0,
    hintCount: 0,
    quizCompleted: false,
    progressPercent: 0,
    studyStartTime: 0,
    keyboardRows: [
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm']
    ]
  },

  onLoad: function () {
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
    if (this.data.studyStartTime && !this.data.quizCompleted) {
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
    let words = util.getVocabularyWords(vocabulary)
    
    words = util.shuffleArray(words).slice(0, 10)
    
    this.setData({
      words: words,
      totalWords: words.length,
      currentWord: words[0],
      currentIndex: 0,
      userInput: '',
      showHint: false,
      showFeedback: false,
      correctCount: 0,
      hintCount: 0,
      quizCompleted: false
    })
  },

  pressKey: function (e) {
    if (this.data.showFeedback) return
    
    const key = e.currentTarget.dataset.key
    const currentInput = this.data.userInput
    
    if (currentInput.length < 50) {
      this.setData({
        userInput: currentInput + key
      })
    }
  },

  deleteChar: function () {
    if (this.data.showFeedback) return
    
    const currentInput = this.data.userInput
    if (currentInput.length > 0) {
      this.setData({
        userInput: currentInput.slice(0, -1)
      })
    }
  },

  showHintToggle: function () {
    if (!this.data.showHint) {
      this.setData({
        showHint: true,
        hintCount: this.data.hintCount + 1
      })
    }
  },

  submitAnswer: function () {
    if (this.data.showFeedback || !this.data.userInput) return
    
    const userAnswer = this.data.userInput.toLowerCase()
    const correctAnswer = this.data.currentWord.word.toLowerCase()
    const isCorrect = userAnswer === correctAnswer

    if (isCorrect) {
      this.setData({
        correctCount: this.data.correctCount + 1
      })
    }

    this.setData({
      showFeedback: true,
      isCorrect: isCorrect
    })
  },

  nextWord: function () {
    const nextIndex = this.data.currentIndex + 1
    
    if (nextIndex >= this.data.words.length) {
      this.saveStudyTime()
      this.setData({
        quizCompleted: true
      })
      return
    }

    this.setData({
      currentIndex: nextIndex,
      currentWord: this.data.words[nextIndex],
      userInput: '',
      showHint: false,
      showFeedback: false,
      isCorrect: false,
      progressPercent: ((nextIndex + 1) / this.data.words.length * 100).toFixed(1)
    })
  },

  restartQuiz: function () {
    this.saveStudyTime()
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
