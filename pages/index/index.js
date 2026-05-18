const app = getApp()
const util = require('../../utils/util.js')
const vocabulary = require('../../data/vocabulary.js')

Page({
  data: {
    greeting: '',
    dateText: '',
    todayStudy: {},
    userStats: {},
    studyPlan: {},
    currentVocabulary: '',
    currentVocabularyInfo: {},
    progressPercent: 0,
    masteredCount: 0,
    totalCount: 0,
    newWordsPercent: 0,
    reviewWordsPercent: 0,
    studyTimeText: '',
    dueReviewCount: 0
  },

  onLoad: function () {
    vocabulary.initVocabularyData()
    this.updateGreeting()
    this.loadData()
  },

  onShow: function () {
    this.loadData()
  },

  updateGreeting: function () {
    const hour = new Date().getHours()
    let greeting = ''
    if (hour < 6) {
      greeting = '夜深了，注意休息'
    } else if (hour < 12) {
      greeting = '早上好，开始学习吧'
    } else if (hour < 18) {
      greeting = '下午好，继续加油'
    } else {
      greeting = '晚上好，今日学习完成了吗'
    }
    this.setData({ greeting })
  },

  loadData: function () {
    const todayStudy = util.getTodayProgress()
    const userStats = util.getUserStats()
    const studyPlan = util.getStudyPlan()
    const currentVocabulary = util.getCurrentVocabulary()
    const vocabularyList = vocabulary.getVocabularyList()
    const currentVocabularyInfo = vocabularyList.find(v => v.id === currentVocabulary) || vocabularyList[1]

    const words = util.getVocabularyWords(currentVocabulary)
    const masteredCount = words.filter(w => w.level >= 8).length
    const totalCount = words.length
    const progressPercent = totalCount > 0 ? (masteredCount / totalCount * 100).toFixed(1) : 0

    const newWordsPercent = studyPlan.dailyNewWords > 0 
      ? Math.min((todayStudy.newWords / studyPlan.dailyNewWords * 100).toFixed(1), 100)
      : 0
    const reviewWordsPercent = studyPlan.dailyReviewWords > 0
      ? Math.min((todayStudy.reviewWords / studyPlan.dailyReviewWords * 100).toFixed(1), 100)
      : 0

    const dueReviewCount = words.filter(w => util.shouldReview(w) && w.level > 0 && w.level < 8).length
    const studyTimeText = util.formatStudyTime(todayStudy.studyTime)

    const now = new Date()
    const dateText = `${now.getMonth() + 1}月${now.getDate()}日 星期${['日','一','二','三','四','五','六'][now.getDay()]}`

    this.setData({
      dateText,
      todayStudy,
      userStats,
      studyPlan,
      currentVocabulary,
      currentVocabularyInfo,
      progressPercent,
      masteredCount,
      totalCount,
      newWordsPercent,
      reviewWordsPercent,
      studyTimeText,
      dueReviewCount
    })
  },

  startLearning: function () {
    wx.navigateTo({
      url: '/pages/study/study'
    })
  },

  startSpelling: function () {
    wx.navigateTo({
      url: '/pages/spelling/spelling'
    })
  },

  startReview: function () {
    wx.navigateTo({
      url: '/pages/study/study?mode=review'
    })
  },

  goToStatistics: function () {
    wx.switchTab({
      url: '/pages/statistics/statistics'
    })
  },

  goToSetting: function () {
    wx.switchTab({
      url: '/pages/setting/setting'
    })
  },

  showVocabularySelector: function () {
    const vocabularyList = vocabulary.getVocabularyList()
    const itemList = vocabularyList.map(v => `${v.icon} ${v.name}`)
    
    wx.showActionSheet({
      itemList: itemList,
      success: (res) => {
        const selectedVocabulary = vocabularyList[res.tapIndex].id
        wx.setStorageSync('currentVocabulary', selectedVocabulary)
        app.globalData.currentVocabulary = selectedVocabulary
        this.loadData()
        wx.showToast({
          title: '词库已切换',
          icon: 'success'
        })
      }
    })
  }
})
