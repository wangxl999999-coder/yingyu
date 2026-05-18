App({
  onLaunch: function () {
    this.initStorage()
    this.checkStudyStreak()
  },

  globalData: {
    userInfo: null,
    currentVocabulary: 'cet4',
    studyPlan: {
      dailyNewWords: 20,
      dailyReviewWords: 50
    },
    todayStudy: {
      date: '',
      newWords: 0,
      reviewWords: 0,
      masteredWords: 0,
      studyTime: 0
    }
  },

  initStorage: function() {
    const vocabularies = wx.getStorageSync('vocabularies')
    if (!vocabularies) {
      wx.setStorageSync('vocabularies', ['primary', 'cet4', 'cet6', 'kaoyan', 'toefl', 'ielts'])
    }

    const studyPlan = wx.getStorageSync('studyPlan')
    if (!studyPlan) {
      wx.setStorageSync('studyPlan', {
        dailyNewWords: 20,
        dailyReviewWords: 50
      })
    } else {
      this.globalData.studyPlan = studyPlan
    }

    const currentVocabulary = wx.getStorageSync('currentVocabulary')
    if (currentVocabulary) {
      this.globalData.currentVocabulary = currentVocabulary
    }

    const userStats = wx.getStorageSync('userStats')
    if (!userStats) {
      wx.setStorageSync('userStats', {
        totalMastered: 0,
        totalStudied: 0,
        studyDays: 0,
        streakDays: 0,
        lastStudyDate: ''
      })
    }

    this.initTodayStudy()
  },

  initTodayStudy: function() {
    const today = this.formatDate(new Date())
    const todayStudy = wx.getStorageSync('todayStudy')
    
    if (!todayStudy || todayStudy.date !== today) {
      wx.setStorageSync('todayStudy', {
        date: today,
        newWords: 0,
        reviewWords: 0,
        masteredWords: 0,
        studyTime: 0
      })
      this.globalData.todayStudy = {
        date: today,
        newWords: 0,
        reviewWords: 0,
        masteredWords: 0,
        studyTime: 0
      }
    } else {
      this.globalData.todayStudy = todayStudy
    }
  },

  checkStudyStreak: function() {
    const userStats = wx.getStorageSync('userStats')
    if (!userStats) return

    const today = this.formatDate(new Date())
    const yesterday = this.formatDate(new Date(Date.now() - 86400000))

    if (userStats.lastStudyDate && userStats.lastStudyDate !== yesterday && userStats.lastStudyDate !== today) {
      userStats.streakDays = 0
      wx.setStorageSync('userStats', userStats)
    }
  },

  formatDate: function(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  updateTodayStudy: function(type, count = 1) {
    const todayStudy = wx.getStorageSync('todayStudy')
    const today = this.formatDate(new Date())

    if (todayStudy.date !== today) {
      this.initTodayStudy()
      return this.updateTodayStudy(type, count)
    }

    if (type === 'new') {
      todayStudy.newWords += count
    } else if (type === 'review') {
      todayStudy.reviewWords += count
    } else if (type === 'mastered') {
      todayStudy.masteredWords += count
    } else if (type === 'time') {
      todayStudy.studyTime += count
    }

    wx.setStorageSync('todayStudy', todayStudy)
    this.globalData.todayStudy = todayStudy
  },

  updateUserStats: function(type, count = 1) {
    const userStats = wx.getStorageSync('userStats')
    const today = this.formatDate(new Date())

    if (type === 'mastered') {
      userStats.totalMastered += count
    } else if (type === 'studied') {
      userStats.totalStudied += count
    }

    if (userStats.lastStudyDate !== today) {
      userStats.studyDays += 1
      const yesterday = this.formatDate(new Date(Date.now() - 86400000))
      if (userStats.lastStudyDate === yesterday) {
        userStats.streakDays += 1
      } else {
        userStats.streakDays = 1
      }
      userStats.lastStudyDate = today
    }

    wx.setStorageSync('userStats', userStats)
  }
})
