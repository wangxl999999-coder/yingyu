const app = getApp()
const util = require('../../utils/util.js')
const vocabulary = require('../../data/vocabulary.js')

Page({
  data: {
    userStats: {},
    studyPlan: {},
    currentVocabulary: '',
    vocabularyList: []
  },

  onLoad: function () {
    this.loadData()
  },

  onShow: function () {
    this.loadData()
  },

  loadData: function () {
    const userStats = util.getUserStats()
    const studyPlan = util.getStudyPlan()
    const currentVocabulary = util.getCurrentVocabulary()
    const vocabularyList = vocabulary.getVocabularyList()

    this.setData({
      userStats,
      studyPlan,
      currentVocabulary,
      vocabularyList
    })
  },

  adjustNewWords: function (e) {
    const direction = parseInt(e.currentTarget.dataset.direction)
    let newCount = this.data.studyPlan.dailyNewWords + direction * 5
    
    newCount = Math.max(5, Math.min(100, newCount))
    
    const newPlan = {
      ...this.data.studyPlan,
      dailyNewWords: newCount
    }
    
    wx.setStorageSync('studyPlan', newPlan)
    app.globalData.studyPlan = newPlan
    
    this.setData({
      studyPlan: newPlan
    })
  },

  adjustReviewWords: function (e) {
    const direction = parseInt(e.currentTarget.dataset.direction)
    let newCount = this.data.studyPlan.dailyReviewWords + direction * 10
    
    newCount = Math.max(10, Math.min(200, newCount))
    
    const newPlan = {
      ...this.data.studyPlan,
      dailyReviewWords: newCount
    }
    
    wx.setStorageSync('studyPlan', newPlan)
    app.globalData.studyPlan = newPlan
    
    this.setData({
      studyPlan: newPlan
    })
  },

  selectVocabulary: function (e) {
    const vocabularyId = e.currentTarget.dataset.id
    
    wx.setStorageSync('currentVocabulary', vocabularyId)
    app.globalData.currentVocabulary = vocabularyId
    
    this.setData({
      currentVocabulary: vocabularyId
    })
    
    wx.showToast({
      title: '词库已切换',
      icon: 'success'
    })
  },

  resetProgress: function () {
    wx.showModal({
      title: '确认重置',
      content: '确定要重置所有学习进度吗？此操作不可恢复。',
      confirmText: '确定重置',
      confirmColor: '#FF4D4F',
      success: (res) => {
        if (res.confirm) {
          this.doResetProgress()
        }
      }
    })
  },

  doResetProgress: function () {
    wx.showLoading({
      title: '重置中...'
    })

    const vocabularyList = vocabulary.getVocabularyList()
    vocabularyList.forEach(vocab => {
      const words = wx.getStorageSync(`words_${vocab.id}`) || []
      const resetWords = words.map(w => ({
        ...w,
        level: 0,
        nextReviewTime: null,
        reviews: [],
        isMastered: false,
        lastReviewTime: null
      }))
      wx.setStorageSync(`words_${vocab.id}`, resetWords)
    })

    wx.setStorageSync('userStats', {
      totalMastered: 0,
      totalStudied: 0,
      studyDays: 0,
      streakDays: 0,
      lastStudyDate: ''
    })

    const today = util.formatDate(new Date())
    wx.setStorageSync('todayStudy', {
      date: today,
      newWords: 0,
      reviewWords: 0,
      masteredWords: 0,
      studyTime: 0
    })

    wx.hideLoading()
    
    this.loadData()
    
    wx.showToast({
      title: '重置完成',
      icon: 'success'
    })
  },

  exportData: function () {
    const userStats = util.getUserStats()
    const studyPlan = util.getStudyPlan()
    const todayStudy = util.getTodayProgress()
    
    const exportData = {
      exportTime: new Date().toISOString(),
      userStats,
      studyPlan,
      todayStudy
    }
    
    wx.setClipboardData({
      data: JSON.stringify(exportData, null, 2),
      success: () => {
        wx.showToast({
          title: '数据已复制到剪贴板',
          icon: 'none',
          duration: 2000
        })
      }
    })
  },

  showAbout: function () {
    wx.showModal({
      title: '关于单词学习',
      content: '这是一款基于艾宾浩斯遗忘曲线的科学记忆单词小程序，帮助你高效记忆英语单词。\n\n主要功能：\n• 多阶段词库选择\n• 卡片式学习\n• 智能复习提醒\n• 拼写测验\n• 学习数据统计',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})
