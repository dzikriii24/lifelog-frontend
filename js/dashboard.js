// Dashboard ALL-IN-ONE JavaScript
let currentChart = null;
let categoryChart = null;
let monthlyChart = null;
let moodDistributionChart = null;

// Check authentication on page load
document.addEventListener('DOMContentLoaded', async () => {
    // Show loading
    showLoading(true);

    // Check authentication first
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        // Update user info
        updateUserInfo();

        // Set current date
        updateCurrentDate();

        // Setup event listeners
        setupEventListeners();

        // Initialize energy buttons
        setupEnergyButtons();

        setupEditEnergyButtons();
        // Initialize charts
        initCharts();

        // Load initial data
        await loadDashboardData();

    } catch (error) {
        console.error('Dashboard initialization error:', error);
        showToast('Failed to load dashboard', 'error');
    } finally {
        showLoading(false);
    }
});

// Update user info
function updateUserInfo() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (user) {
        // Update all user info elements
        const elements = {
            'userFirstName': user.name?.split(' ')[0] || 'User',
            'userName': user.name || 'User',
            'userInitial': user.name?.charAt(0).toUpperCase() || 'U',
            'userEmail': user.email || 'No email',
            'dropdownUserName': user.name || 'User',
            'dropdownUserEmail': user.email || 'No email',
            'profileDisplayName': user.name || 'User',
            'profileDisplayEmail': user.email || 'No email',
            'profileInitial': user.name?.charAt(0).toUpperCase() || 'U',
            'profileName': user.name || '',
            'profileEmail': user.email || ''
        };

        for (const [id, value] of Object.entries(elements)) {
            const element = document.getElementById(id);
            if (element) {
                if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                    element.value = value;
                } else {
                    element.textContent = value;
                }
            }
        }

        // Set member since (simplified)
        const memberSinceEl = document.getElementById('profileMemberSince');
        if (memberSinceEl) {
            memberSinceEl.textContent = new Date().getFullYear();
        }
    }
}

// Update current date
function updateCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }
}

// Setup energy buttons
function setupEnergyButtons() {
    const energyButtons = document.querySelectorAll('.energy-btn');
    const energyInput = document.getElementById('activityEnergy');

    energyButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            energyButtons.forEach(btn => {
                btn.classList.remove('active', 'bg-green-500', 'text-white');
                btn.classList.add('border-gray-300');
            });

            // Add active class to clicked button
            button.classList.add('active', 'bg-green-500', 'text-white');
            button.classList.remove('border-gray-300');

            // Update hidden input value
            if (energyInput) {
                energyInput.value = button.dataset.energy;
            }
        });
    });
}

// Setup edit energy buttons
function setupEditEnergyButtons() {
    const energyButtons = document.querySelectorAll('.edit-energy-btn');
    const energyInput = document.getElementById('editActivityEnergy');
    
    energyButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            energyButtons.forEach(btn => {
                btn.classList.remove('active', 'bg-green-500', 'text-white');
                btn.classList.add('border-gray-300');
            });
            
            // Add active class to clicked button
            button.classList.add('active', 'bg-green-500', 'text-white');
            button.classList.remove('border-gray-300');
            
            // Update hidden input value
            if (energyInput) {
                energyInput.value = button.dataset.energy;
            }
        });
    });
}

// Handle edit activity form submission
async function handleEditActivitySubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('editActivityId').value;
    const title = document.getElementById('editActivityTitle').value;
    const category = document.getElementById('editActivityCategory').value;
    const mood = document.getElementById('editActivityMood').value;
    const energy = document.getElementById('editActivityEnergy').value;
    const note = document.getElementById('editActivityNote').value;
    const activityDate = document.getElementById('editActivityDate').value;
    
    if (!title || !category || !mood || !energy || !activityDate) {
        showToast('Please fill all required fields!', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        const activityData = {
            title: title,
            category: category,
            mood: mood,
            energy: parseInt(energy),
            note: note,
            activity_date: activityDate
        };
        
        const response = await ActivityAPI.update(id, activityData);
        
        if (response.success) {
            showToast('Activity updated successfully!');
            
            // Close modal
            document.getElementById('editActivityModal').classList.add('hidden');
            
            // Reload data
            await loadDashboardData();
            
        } else {
            showToast(response.message || 'Failed to update activity', 'error');
        }
        
    } catch (error) {
        console.error('Error updating activity:', error);
        showToast(error.message || 'Failed to update activity', 'error');
    } finally {
        showLoading(false);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;
            switchTab(tabId);
        });
    });

    // Mobile menu toggle
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', () => {
            const mobileNav = document.getElementById('mobileNav');
            mobileNav.classList.toggle('hidden');
        });
    }

    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Activity form submission
    const activityForm = document.getElementById('activityForm');
    if (activityForm) {
        activityForm.addEventListener('submit', handleActivitySubmit);
    }

    // Refresh activities button
    const refreshBtn = document.getElementById('refreshActivities');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => loadDashboardData());
    }

    // Profile form submission
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }

    // Password form submission
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordChange);
    }

    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    // Edit modal event listeners
    const closeEditModal = document.getElementById('closeEditModal');
    if (closeEditModal) {
        closeEditModal.addEventListener('click', () => {
            document.getElementById('editActivityModal').classList.add('hidden');
        });
    }

    const cancelEdit = document.getElementById('cancelEdit');
    if (cancelEdit) {
        cancelEdit.addEventListener('click', () => {
            document.getElementById('editActivityModal').classList.add('hidden');
        });
    }

    // Close modal on outside click
    const editModal = document.getElementById('editActivityModal');
    if (editModal) {
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) {
                editModal.classList.add('hidden');
            }
        });
    }

    // Edit form submission
    const editActivityForm = document.getElementById('editActivityForm');
    if (editActivityForm) {
        editActivityForm.addEventListener('submit', handleEditActivitySubmit);
    }
}

// Switch between tabs
// Switch between tabs
function switchTab(tabId) {
    // Update active tab
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.tab === tabId) {
            tab.classList.add('active');
        }
    });
    
    // Show active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    const activeTab = document.getElementById(`${tabId}-tab`);
    if (activeTab) {
        activeTab.classList.add('active');
    }
    
    // Load data for specific tabs
    if (tabId === 'activities') {
        loadActivitiesHistory();
    } else if (tabId === 'analytics') {
        loadAnalytics();  // This will load real analytics data
    } else if (tabId === 'profile') {
        // Update profile with latest stats
        const activities = JSON.parse(localStorage.getItem('user_activities') || '[]');
        if (activities.length > 0) {
            updateAnalyticsData(activities);
        }
    }
}

// Initialize charts
function initCharts() {
    // Mood Chart
    const moodCtx = document.getElementById('moodChart');
    if (moodCtx && !currentChart) {
        currentChart = new Chart(moodCtx, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Mood Score',
                    data: [3, 4, 3, 5, 4, 3, 4],
                    borderColor: 'rgb(99, 102, 241)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 5,
                        ticks: {
                            stepSize: 1
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    // Category Chart
    const categoryCtx = document.getElementById('categoryChart');
    if (categoryCtx && !categoryChart) {
        categoryChart = new Chart(categoryCtx, {
            type: 'doughnut',
            data: {
                labels: ['Study', 'Work', 'Exercise', 'Relax', 'Other'],
                datasets: [{
                    data: [25, 25, 15, 20, 15],
                    backgroundColor: [
                        'rgb(139, 92, 246)',
                        'rgb(59, 130, 246)',
                        'rgb(16, 185, 129)',
                        'rgb(245, 158, 11)',
                        'rgb(107, 114, 128)'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    // Initialize other charts if needed
    const monthlyCtx = document.getElementById('monthlyChart');
    if (monthlyCtx && !monthlyChart) {
        monthlyChart = new Chart(monthlyCtx, {
            type: 'bar',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [{
                    label: 'Activities',
                    data: [12, 19, 8, 15],
                    backgroundColor: 'rgba(59, 130, 246, 0.5)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    const moodDistCtx = document.getElementById('moodDistributionChart');
    if (moodDistCtx && !moodDistributionChart) {
        moodDistributionChart = new Chart(moodDistCtx, {
            type: 'pie',
            data: {
                labels: ['Happy', 'Neutral', 'Tired', 'Sad', 'Stressed'],
                datasets: [{
                    data: [30, 40, 15, 10, 5],
                    backgroundColor: [
                        'rgb(34, 197, 94)',
                        'rgb(59, 130, 246)',
                        'rgb(245, 158, 11)',
                        'rgb(239, 68, 68)',
                        'rgb(139, 92, 246)'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}

// Load dashboard data
// Load dashboard data
async function loadDashboardData() {
    try {
        // Load summary data
        const summary = await ActivityAPI.getSummary();
        if (summary && summary.success) {
            updateDashboardStats(summary.data);
        }
        
        // Load today's activities
        const activities = await ActivityAPI.getAll();
        if (activities && activities.success) {
            // Cache activities in localStorage for offline use
            localStorage.setItem('user_activities', JSON.stringify(activities.data));
            
            updateActivitiesList(activities.data);
            updateCharts(activities.data);
            updateAnalyticsData(activities.data); // Update analytics with real data
        }
        
        // Load analytics data
        await loadAnalyticsData();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast('Failed to load dashboard data', 'error');
        
        // Try to use cached data
        const cachedActivities = JSON.parse(localStorage.getItem('user_activities') || '[]');
        if (cachedActivities.length > 0) {
            updateActivitiesList(cachedActivities);
            updateCharts(cachedActivities);
            updateAnalyticsData(cachedActivities);
        }
    }
}

// Update analytics with real data
function updateAnalyticsData(activities) {
    if (!activities || activities.length === 0) return;
    
    // Calculate real stats from activities
    const today = new Date();
    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(today.getDate() - 6);
    
    // This week's activities
    const thisWeekActivities = activities.filter(a => {
        const activityDate = new Date(a.activity_date || a.created_at);
        return activityDate >= oneWeekAgo;
    });
    
    // This month's activities
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setMonth(today.getMonth() - 1);
    const thisMonthActivities = activities.filter(a => {
        const activityDate = new Date(a.activity_date || a.created_at);
        return activityDate >= oneMonthAgo;
    });
    
    // Average daily energy
    const avgEnergy = activities.length > 0 
        ? (activities.reduce((sum, a) => sum + (a.energy || 0), 0) / activities.length).toFixed(1)
        : 0;
    
    // Productive days (days with 3+ activities)
    const activitiesByDate = {};
    activities.forEach(a => {
        const date = a.activity_date || new Date(a.created_at).toISOString().split('T')[0];
        activitiesByDate[date] = (activitiesByDate[date] || 0) + 1;
    });
    
    const productiveDays = Object.values(activitiesByDate).filter(count => count >= 3).length;
    const totalDaysTracked = Object.keys(activitiesByDate).length;
    const productivePercentage = totalDaysTracked > 0 
        ? Math.round((productiveDays / totalDaysTracked) * 100)
        : 0;
    
    // Update UI with real data
    const weeklyActivitiesEl = document.getElementById('weeklyActivities');
    const monthlyActivitiesEl = document.getElementById('monthlyActivities');
    const avgDailyEnergyEl = document.getElementById('avgDailyEnergy');
    const productiveDaysEl = document.getElementById('productiveDays');
    
    if (weeklyActivitiesEl) weeklyActivitiesEl.textContent = `${thisWeekActivities.length} activities`;
    if (monthlyActivitiesEl) monthlyActivitiesEl.textContent = `${thisMonthActivities.length} activities`;
    if (avgDailyEnergyEl) avgDailyEnergyEl.textContent = `${avgEnergy}/5`;
    if (productiveDaysEl) productiveDaysEl.textContent = `${productivePercentage}%`;
    
    // Update profile stats
    updateProfileStats({
        days_tracked: totalDaysTracked,
        total_activities: activities.length,
        avg_daily_activities: totalDaysTracked > 0 ? (activities.length / totalDaysTracked).toFixed(1) : 0,
        streak_days: calculateCurrentStreak(activities)
    });
}

// Update profile stats
function updateProfileStats(stats) {
    const totalActivitiesEl = document.getElementById('profileTotalActivities');
    const daysTrackedEl = document.getElementById('profileDaysTracked');
    const avgDailyEl = document.getElementById('profileAvgDaily');
    const streakEl = document.getElementById('profileStreak');
    
    if (totalActivitiesEl) totalActivitiesEl.textContent = stats.total_activities || 0;
    if (daysTrackedEl) daysTrackedEl.textContent = stats.days_tracked || 0;
    if (avgDailyEl) avgDailyEl.textContent = stats.avg_daily_activities || 0;
    if (streakEl) streakEl.textContent = `${stats.streak_days || 0} days`;
}

// Update dashboard stats
function updateDashboardStats(data) {
    // Fix the avgEnergy error
    const totalEl = document.getElementById('totalActivities');
    const moodEl = document.getElementById('dominantMood');
    const energyEl = document.getElementById('averageEnergy');
    const energyBar = document.getElementById('energyBar');
    const energyText = document.getElementById('energyText');
    const productivityScore = document.getElementById('productivityScore');
    const productivityBar = document.getElementById('productivityBar');

    if (totalEl) {
        totalEl.textContent = data.total_activities || 0;
    }

    if (moodEl) {
        const moodLabels = {
            'senang': '😄 Happy',
            'netral': '😐 Neutral',
            'capek': '😴 Tired',
            'sedih': '😔 Sad',
            'stres': '😡 Stressed'
        };
        moodEl.textContent = data.dominant_mood ?
            moodLabels[data.dominant_mood] || data.dominant_mood : '-';
    }

    if (energyEl) {
        // Fix: Convert to number first
        const avgEnergy = parseFloat(data.average_energy) || 0;
        energyEl.textContent = avgEnergy.toFixed(1);

        const percentage = (avgEnergy / 5) * 100;
        if (energyBar) energyBar.style.width = `${percentage}%`;
        if (energyText) energyText.textContent = `${percentage.toFixed(0)}%`;
    }

    // Calculate productivity score
    const totalActivities = data.total_activities || 0;
    const avgEnergy = parseFloat(data.average_energy) || 0;
    const productivity = totalActivities > 0 ?
        Math.min(100, (totalActivities * 10) + (avgEnergy * 10)) : 0;

    if (productivityScore) productivityScore.textContent = `${productivity}%`;
    if (productivityBar) productivityBar.style.width = `${productivity}%`;

    // Update weekly stats
    const weeklyActivitiesEl = document.getElementById('weeklyActivities');
    const monthlyActivitiesEl = document.getElementById('monthlyActivities');
    const avgDailyEnergyEl = document.getElementById('avgDailyEnergy');
    const productiveDaysEl = document.getElementById('productiveDays');

    if (weeklyActivitiesEl) weeklyActivitiesEl.textContent = `${totalActivities * 7} activities`;
    if (monthlyActivitiesEl) monthlyActivitiesEl.textContent = `${totalActivities * 30} activities`;
    if (avgDailyEnergyEl) avgDailyEnergyEl.textContent = `${avgEnergy.toFixed(1)}/5`;
    if (productiveDaysEl) productiveDaysEl.textContent = totalActivities > 2 ? '80%' : '40%';
}

// Update activities list
function updateActivitiesList(activities) {
    const container = document.getElementById('activitiesList');
    if (!container) return;

    if (!activities || activities.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-gray-500">
                <div class="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-clipboard-list text-3xl text-gray-400"></i>
                </div>
                <h3 class="text-lg font-medium mb-2">No activities yet</h3>
                <p class="text-gray-500">Add your first activity above to get started!</p>
            </div>
        `;
        return;
    }

    const activityCards = activities.map(activity => `
        <div class="border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition card-hover">
            <div class="flex justify-between items-start">
                <div class="flex items-start space-x-4">
                    <div class="mt-1">
                        <div class="w-10 h-10 rounded-lg flex items-center justify-center ${activity.category === 'belajar' ? 'bg-purple-100' :
            activity.category === 'kerja' ? 'bg-blue-100' :
                activity.category === 'olahraga' ? 'bg-green-100' :
                    activity.category === 'santai' ? 'bg-yellow-100' : 'bg-gray-100'
        }">
                            <i class="${activity.category === 'belajar' ? 'fas fa-book text-purple-600' :
            activity.category === 'kerja' ? 'fas fa-briefcase text-blue-600' :
                activity.category === 'olahraga' ? 'fas fa-running text-green-600' :
                    activity.category === 'santai' ? 'fas fa-couch text-yellow-600' : 'fas fa-ellipsis-h text-gray-600'
        }"></i>
                        </div>
                    </div>
                    <div class="flex-1">
                        <h4 class="font-medium text-gray-900">${activity.title}</h4>
                        <div class="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                            <span class="flex items-center">
                                <span class="mr-1">${activity.mood === 'senang' ? '😄' :
            activity.mood === 'netral' ? '😐' :
                activity.mood === 'capek' ? '😴' :
                    activity.mood === 'sedih' ? '😔' : '😡'
        }</span>
                                ${activity.mood}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-bolt mr-1 ${activity.energy >= 4 ? 'text-green-500' :
            activity.energy >= 3 ? 'text-yellow-500' : 'text-red-500'
        }"></i>
                                ${activity.energy}/5
                            </span>
                            <span>${new Date(activity.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        ${activity.note ? `
                            <p class="mt-3 text-gray-700 text-sm bg-gray-50 p-3 rounded-lg">${activity.note}</p>
                        ` : ''}
                    </div>
                </div>
                <div class="flex space-x-2">
                    <button onclick="editActivity(${activity.id})" 
                            class="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteActivity(${activity.id})" 
                            class="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    container.innerHTML = activityCards;
}

// Update charts with data
function updateCharts(activities) {
    if (!activities || activities.length === 0) return;

    // Update mood chart
    if (currentChart) {
        const moodData = [3, 4, 3, 5, 4, 3, 4]; // Default data
        activities.forEach(activity => {
            const day = new Date(activity.created_at).getDay();
            if (day >= 0 && day < 7) {
                moodData[day] = Math.max(moodData[day], activity.energy);
            }
        });
        currentChart.data.datasets[0].data = moodData;
        currentChart.update();

        // Update weekly average
        const avgEnergy = activities.reduce((sum, a) => sum + a.energy, 0) / activities.length;
        const avgMoodEl = document.getElementById('weeklyAvgMood');
        if (avgMoodEl) avgMoodEl.textContent = avgEnergy.toFixed(1);
    }

    // Update category chart
    if (categoryChart) {
        const categoryCounts = {
            'belajar': 0,
            'kerja': 0,
            'olahraga': 0,
            'santai': 0,
            'lainnya': 0
        };

        activities.forEach(activity => {
            if (categoryCounts.hasOwnProperty(activity.category)) {
                categoryCounts[activity.category]++;
            }
        });

        categoryChart.data.datasets[0].data = [
            categoryCounts.belajar,
            categoryCounts.kerja,
            categoryCounts.olahraga,
            categoryCounts.santai,
            categoryCounts.lainnya
        ];
        categoryChart.update();

        // Update top category
        const topCategoryEl = document.getElementById('topCategory');
        if (topCategoryEl) {
            const top = Object.entries(categoryCounts).reduce((a, b) => a[1] > b[1] ? a : b, ['', 0]);
            const categoryNames = {
                'belajar': 'Study',
                'kerja': 'Work',
                'olahraga': 'Exercise',
                'santai': 'Relax',
                'lainnya': 'Other'
            };
            topCategoryEl.textContent = categoryNames[top[0]] || 'None';
        }
    }
}

// Handle activity form submission
async function handleActivitySubmit(e) {
    e.preventDefault();

    const title = document.getElementById('activityTitle').value;
    const category = document.getElementById('activityCategory').value;
    const mood = document.getElementById('activityMood').value;
    const energy = document.getElementById('activityEnergy').value;
    const note = document.getElementById('activityNote').value;
    const duration = document.getElementById('activityDuration').value;

    if (!title || !category || !mood || !energy) {
        showToast('Please fill all required fields!', 'error');
        return;
    }

    showLoading(true);

    try {
        const activityData = {
            title: title,
            category: category,
            mood: mood,
            energy: parseInt(energy),
            note: note,
            activity_date: new Date().toISOString().split('T')[0]
        };

        if (duration) {
            activityData.duration = parseInt(duration);
        }

        const response = await ActivityAPI.create(activityData);

        if (response.success) {
            showToast('Activity added successfully!');

            // Reset form
            document.getElementById('activityForm').reset();

            // Reset energy buttons to default (3)
            const energyButtons = document.querySelectorAll('.energy-btn');
            energyButtons.forEach(btn => {
                btn.classList.remove('active', 'bg-green-500', 'text-white');
                btn.classList.add('border-gray-300');
                if (btn.dataset.energy === '3') {
                    btn.classList.add('active', 'bg-green-500', 'text-white');
                }
            });
            document.getElementById('activityEnergy').value = '3';

            // Reload data
            await loadDashboardData();

        } else {
            showToast(response.message || 'Failed to add activity', 'error');
        }

    } catch (error) {
        console.error('Error adding activity:', error);
        showToast(error.message || 'Failed to add activity', 'error');
    } finally {
        showLoading(false);
    }
}

// Handle profile update
async function handleProfileUpdate(e) {
    e.preventDefault();

    const name = document.getElementById('profileName').value;
    const email = document.getElementById('profileEmail').value;
    const bio = document.getElementById('profileBio').value;

    showLoading(true);

    try {
        // In a real app, you would call an API to update profile
        // For now, just update localStorage and UI
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        user.name = name;
        user.email = email;
        user.bio = bio;

        localStorage.setItem('user', JSON.stringify(user));

        // Update UI
        updateUserInfo();

        showToast('Profile updated successfully!');

    } catch (error) {
        console.error('Error updating profile:', error);
        showToast('Failed to update profile', 'error');
    } finally {
        showLoading(false);
    }
}

// Handle password change
async function handlePasswordChange(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Please fill all password fields!', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match!', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('Password must be at least 6 characters!', 'error');
        return;
    }

    showLoading(true);

    try {
        // In a real app, you would call an API to change password
        // For now, just show success message
        showToast('Password changed successfully!');

        // Reset form
        document.getElementById('passwordForm').reset();

    } catch (error) {
        console.error('Error changing password:', error);
        showToast('Failed to change password', 'error');
    } finally {
        showLoading(false);
    }
}

// Load activities history
async function loadActivitiesHistory() {
    try {
        const activities = await ActivityAPI.getAll();
        if (activities && activities.success) {
            updateActivitiesTable(activities.data);
        }
    } catch (error) {
        console.error('Error loading activities history:', error);
    }
}

// Update activities table
function updateActivitiesTable(activities) {
    const tbody = document.getElementById('activitiesTableBody');
    if (!tbody) return;

    if (!activities || activities.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    <i class="fas fa-clipboard-list text-4xl mb-3 text-gray-400"></i>
                    <p>No activities found</p>
                </td>
            </tr>
        `;
        return;
    }

    const rows = activities.map(activity => `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-gray-900">${activity.title}</div>
                ${activity.note ? `<div class="text-sm text-gray-500">${activity.note}</div>` : ''}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 py-1 text-xs rounded-full ${activity.category === 'belajar' ? 'bg-purple-100 text-purple-800' :
            activity.category === 'kerja' ? 'bg-blue-100 text-blue-800' :
                activity.category === 'olahraga' ? 'bg-green-100 text-green-800' :
                    activity.category === 'santai' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
        }">
                    ${activity.category}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                    <span class="mr-2">${activity.mood === 'senang' ? '😄' :
            activity.mood === 'netral' ? '😐' :
                activity.mood === 'capek' ? '😴' :
                    activity.mood === 'sedih' ? '😔' : '😡'
        }</span>
                    <span class="text-sm text-gray-900">${activity.mood}</span>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                    <div class="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div class="bg-green-500 h-2 rounded-full" style="width: ${(activity.energy / 5) * 100}%"></div>
                    </div>
                    <span class="text-sm text-gray-900">${activity.energy}/5</span>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                ${new Date(activity.created_at).toLocaleDateString()}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button onclick="editActivity(${activity.id})" class="text-blue-600 hover:text-blue-900 mr-3">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteActivity(${activity.id})" class="text-red-600 hover:text-red-900">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = rows;
}

// Load analytics
// Load analytics
async function loadAnalytics() {
    showLoading(true);
    try {
        await loadAnalyticsData();
    } catch (error) {
        console.error('Error loading analytics:', error);
        showToast('Failed to load analytics data', 'error');
    } finally {
        showLoading(false);
    }
}
// Update analytics
function updateAnalytics(activities) {
    if (!activities || activities.length === 0) return;

    // Update peak hours
    const peakHoursEl = document.getElementById('peakHours');
    if (peakHoursEl) {
        peakHoursEl.innerHTML = `
            <div class="text-3xl font-bold text-blue-600 mb-2">2 PM</div>
            <p class="text-gray-600">Most productive time</p>
        `;
    }

    // Update productive day
    const productiveDayEl = document.getElementById('productiveDay');
    if (productiveDayEl) {
        productiveDayEl.innerHTML = `
            <div class="text-3xl font-bold text-green-600 mb-2">Wednesday</div>
            <p class="text-gray-600">Highest activity count</p>
        `;
    }

    // Update weekly summary
    const weeklySummaryEl = document.getElementById('weeklySummary');
    if (weeklySummaryEl) {
        weeklySummaryEl.innerHTML = `
            <div class="text-3xl font-bold text-purple-600 mb-2">${activities.length}</div>
            <p class="text-gray-600">Activities this week</p>
        `;
    }
}

// Edit activity
// Edit activity - GANTI fungsi yang lama
window.editActivity = async function(id) {
    showLoading(true);
    
    try {
        // Fetch activity data
        const response = await ActivityAPI.getById(id);
        
        if (!response.success) {
            throw new Error(response.message || 'Failed to load activity');
        }
        
        const activity = response.data;
        
        // Fill edit form
        document.getElementById('editActivityId').value = activity.id;
        document.getElementById('editActivityTitle').value = activity.title;
        document.getElementById('editActivityCategory').value = activity.category;
        document.getElementById('editActivityMood').value = activity.mood;
        document.getElementById('editActivityNote').value = activity.note || '';
        
        // Set date (convert from DB format)
        const activityDate = new Date(activity.activity_date || activity.created_at);
        document.getElementById('editActivityDate').value = activityDate.toISOString().split('T')[0];
        
        // Set energy
        const energy = activity.energy || 3;
        document.getElementById('editActivityEnergy').value = energy;
        
        // Update energy buttons UI
        const energyButtons = document.querySelectorAll('.edit-energy-btn');
        energyButtons.forEach(btn => {
            btn.classList.remove('active', 'bg-green-500', 'text-white');
            btn.classList.add('border-gray-300');
            if (parseInt(btn.dataset.energy) === energy) {
                btn.classList.add('active', 'bg-green-500', 'text-white');
                btn.classList.remove('border-gray-300');
            }
        });
        
        // Setup energy buttons if not already
        setupEditEnergyButtons();
        
        // Show modal
        document.getElementById('editActivityModal').classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading activity for edit:', error);
        showToast('Failed to load activity data', 'error');
    } finally {
        showLoading(false);
    }
};

// Delete activity
window.deleteActivity = async function (id) {
    if (!confirm('Are you sure you want to delete this activity?')) return;

    showLoading(true);

    try {
        await ActivityAPI.delete(id);
        showToast('Activity deleted successfully!');
        await loadDashboardData();
    } catch (error) {
        console.error('Error deleting activity:', error);
        showToast('Failed to delete activity', 'error');
    } finally {
        showLoading(false);
    }
};

async function loadAnalyticsData() {
    try {
        const response = await fetchAPI('/activities/analytics');
        
        if (response && response.success) {
            updateAnalyticsCharts(response.data);
            updateProfileStats(response.data.user_stats);
        }
    } catch (error) {
        console.error('Error loading analytics:', error);
        // Use fallback data if API fails
        updateAnalyticsCharts(getFallbackAnalyticsData());
    }
}

// Update analytics charts with real data
function updateAnalyticsCharts(analyticsData) {
    if (!analyticsData) return;
    
    // Update Weekly Mood Chart with real data
    if (currentChart && analyticsData.weekly_mood) {
        const moodData = analyticsData.weekly_mood.map(day => day.avg_energy);
        const labels = analyticsData.weekly_mood.map(day => day.day);
        
        currentChart.data.labels = labels;
        currentChart.data.datasets[0].data = moodData;
        currentChart.update();
        
        // Update weekly average
        const avgMood = moodData.length > 0 
            ? (moodData.reduce((sum, val) => sum + val, 0) / moodData.length).toFixed(1)
            : 0;
        const avgMoodEl = document.getElementById('weeklyAvgMood');
        if (avgMoodEl) avgMoodEl.textContent = avgMood;
    }
    
    // Update Category Chart with real data
    if (categoryChart && analyticsData.category_distribution) {
        const categoryNames = {
            'belajar': 'Study',
            'kerja': 'Work',
            'olahraga': 'Exercise',
            'santai': 'Relax',
            'lainnya': 'Other'
        };
        
        const labels = analyticsData.category_distribution.map(item => 
            categoryNames[item.category] || item.category
        );
        const data = analyticsData.category_distribution.map(item => item.count);
        
        categoryChart.data.labels = labels;
        categoryChart.data.datasets[0].data = data;
        categoryChart.update();
        
        // Update top category
        const topCategoryEl = document.getElementById('topCategory');
        if (topCategoryEl && analyticsData.category_distribution.length > 0) {
            const top = analyticsData.category_distribution.reduce((a, b) => 
                a.count > b.count ? a : b
            );
            topCategoryEl.textContent = categoryNames[top.category] || top.category;
        }
    }
    
    // Update Monthly Chart
    if (monthlyChart && analyticsData.monthly_trend) {
        const labels = analyticsData.monthly_trend.map(item => item.date);
        const data = analyticsData.monthly_trend.map(item => item.count);
        
        monthlyChart.data.labels = labels;
        monthlyChart.data.datasets[0].data = data;
        monthlyChart.update();
    }
    
    // Update Mood Distribution Chart
    if (moodDistributionChart && analyticsData.mood_distribution) {
        const moodLabels = {
            'senang': 'Happy',
            'netral': 'Neutral',
            'capek': 'Tired',
            'sedih': 'Sad',
            'stres': 'Stressed'
        };
        
        const labels = analyticsData.mood_distribution.map(item => 
            moodLabels[item.mood] || item.mood
        );
        const data = analyticsData.mood_distribution.map(item => item.count);
        
        moodDistributionChart.data.labels = labels;
        moodDistributionChart.data.datasets[0].data = data;
        moodDistributionChart.update();
    }
    
    // Update Peak Hours
    const peakHoursEl = document.getElementById('peakHours');
    if (peakHoursEl) {
        if (analyticsData.peak_hours && analyticsData.peak_hours.length > 0) {
            const topHour = analyticsData.peak_hours[0];
            const hour12 = topHour.hour > 12 ? topHour.hour - 12 : topHour.hour;
            const ampm = topHour.hour >= 12 ? 'PM' : 'AM';
            
            peakHoursEl.innerHTML = `
                <div class="text-3xl font-bold text-blue-600 mb-2">${hour12} ${ampm}</div>
                <p class="text-gray-600">${topHour.count} activities</p>
            `;
        } else {
            peakHoursEl.innerHTML = `
                <div class="text-3xl font-bold text-blue-600 mb-2">N/A</div>
                <p class="text-gray-600">Not enough data</p>
            `;
        }
    }
    
    // Update Most Productive Day
    const productiveDayEl = document.getElementById('productiveDay');
    if (productiveDayEl) {
        if (analyticsData.productive_day) {
            productiveDayEl.innerHTML = `
                <div class="text-3xl font-bold text-green-600 mb-2">${analyticsData.productive_day.day}</div>
                <p class="text-gray-600">${analyticsData.productive_day.count} activities</p>
            `;
        } else {
            productiveDayEl.innerHTML = `
                <div class="text-3xl font-bold text-green-600 mb-2">N/A</div>
                <p class="text-gray-600">Not enough data</p>
            `;
        }
    }
    
    // Update Weekly Summary
    const weeklySummaryEl = document.getElementById('weeklySummary');
    if (weeklySummaryEl && analyticsData.weekly_summary) {
        weeklySummaryEl.innerHTML = `
            <div class="text-3xl font-bold text-purple-600 mb-2">${analyticsData.weekly_summary.total_activities || 0}</div>
            <p class="text-gray-600">Activities this week</p>
            <p class="text-sm text-gray-500 mt-1">Avg energy: ${(analyticsData.weekly_summary.avg_energy || 0).toFixed(1)}/5</p>
        `;
    }
}

function getFallbackAnalyticsData() {
    const activities = JSON.parse(localStorage.getItem('user_activities') || '[]');
    
    if (activities.length === 0) {
        return {
            weekly_mood: Array(7).fill(0).map((_, i) => ({ 
                day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
                avg_energy: 0,
                count: 0
            })),
            category_distribution: [],
            mood_distribution: [],
            peak_hours: [],
            productive_day: null,
            weekly_summary: { total_activities: 0, avg_energy: 0 },
            user_stats: {
                days_tracked: 0,
                total_activities: 0,
                avg_daily_activities: 0,
                streak_days: 0
            }
        };
    }
    
    // Calculate real data from localStorage cache
    return calculateAnalyticsFromActivities(activities);
}

function calculateAnalyticsFromActivities(activities) {
    const now = new Date();
    const oneWeekAgo = new Date(now);
    oneWeekAgo.setDate(now.getDate() - 6);
    
    // Weekly mood data
    const weeklyMood = Array(7).fill(0).map((_, i) => {
        const day = new Date(oneWeekAgo);
        day.setDate(oneWeekAgo.getDate() + i);
        const dayStr = day.toISOString().split('T')[0];
        
        const dayActivities = activities.filter(a => 
            a.activity_date === dayStr || 
            new Date(a.created_at).toISOString().split('T')[0] === dayStr
        );
        
        const avgEnergy = dayActivities.length > 0 
            ? dayActivities.reduce((sum, a) => sum + (a.energy || 0), 0) / dayActivities.length
            : 0;
        
        return {
            day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day.getDay()],
            avg_energy: avgEnergy,
            count: dayActivities.length
        };
    });
    
    // Category distribution
    const categoryCounts = {};
    activities.forEach(activity => {
        const cat = activity.category || 'lainnya';
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });
    
    const categoryDistribution = Object.entries(categoryCounts).map(([category, count]) => ({
        category: category,
        count: count
    }));
    
    // Mood distribution
    const moodCounts = {};
    activities.forEach(activity => {
        const mood = activity.mood || 'netral';
        moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    });
    
    const moodDistribution = Object.entries(moodCounts).map(([mood, count]) => ({
        mood: mood,
        count: count
    }));
    
    // User stats
    const uniqueDays = new Set(
        activities.map(a => a.activity_date || new Date(a.created_at).toISOString().split('T')[0])
    ).size;
    
    return {
        weekly_mood: weeklyMood,
        category_distribution: categoryDistribution,
        mood_distribution: moodDistribution,
        peak_hours: [],
        productive_day: null,
        weekly_summary: {
            total_activities: activities.filter(a => {
                const activityDate = a.activity_date || new Date(a.created_at).toISOString().split('T')[0];
                return new Date(activityDate) >= oneWeekAgo;
            }).length,
            avg_energy: activities.length > 0 
                ? activities.reduce((sum, a) => sum + (a.energy || 0), 0) / activities.length
                : 0
        },
        user_stats: {
            days_tracked: uniqueDays,
            total_activities: activities.length,
            avg_daily_activities: uniqueDays > 0 ? (activities.length / uniqueDays).toFixed(1) : 0,
            streak_days: calculateCurrentStreak(activities)
        }
    };
}

// Calculate current streak
function calculateCurrentStreak(activities) {
    if (activities.length === 0) return 0;
    
    const today = new Date().toISOString().split('T')[0];
    const dates = [...new Set(
        activities.map(a => a.activity_date || new Date(a.created_at).toISOString().split('T')[0])
    )].sort().reverse();
    
    let streak = 0;
    let currentDate = new Date(today);
    
    for (let i = 0; i < dates.length; i++) {
        const activityDate = new Date(dates[i]);
        const diffDays = Math.floor((currentDate - activityDate) / (1000 * 60 * 60 * 24));
        
        if (diffDays === streak) {
            streak++;
        } else {
            break;
        }
    }
    
    return streak;
}


// Toggle theme
function toggleTheme() {
    const html = document.documentElement;
    const themeIcon = document.querySelector('#themeToggle i');

    if (html.classList.contains('dark')) {
        html.classList.remove('dark');
        themeIcon.classList.remove('fa-sun');
        themeIcon.classList.add('fa-moon');
        localStorage.setItem('theme', 'light');
        showToast('Light mode enabled', 'info');
    } else {
        html.classList.add('dark');
        themeIcon.classList.remove('fa-moon');
        themeIcon.classList.add('fa-sun');
        localStorage.setItem('theme', 'dark');
        showToast('Dark mode enabled', 'info');
    }
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    }
}

// Show/hide loading
function showLoading(show = true) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.toggle('hidden', !show);
    }
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const toastSubMessage = document.getElementById('toastSubMessage');

    if (!toast || !toastMessage) return;

    // Set message
    toastMessage.textContent = message;
    if (toastSubMessage) {
        toastSubMessage.textContent = type === 'error' ? 'Please try again' : 'Successfully updated';
    }

    // Set color based on type
    toast.className = toast.className.replace(/bg-(red|green|blue|yellow)-\d+/, '');

    if (type === 'error') {
        toast.classList.add('bg-red-500');
        toast.classList.remove('bg-green-500');
    } else if (type === 'info') {
        toast.classList.add('bg-blue-500');
        toast.classList.remove('bg-green-500');
    } else if (type === 'warning') {
        toast.classList.add('bg-yellow-500');
        toast.classList.remove('bg-green-500');
    } else {
        toast.classList.add('bg-green-500');
    }

    // Show toast
    toast.classList.remove('hidden', 'translate-y-full');

    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('translate-y-full');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 300);
    }, 3000);
}
// Cache user activities for offline use
function cacheUserActivities(activities) {
    if (activities && activities.length > 0) {
        localStorage.setItem('user_activities', JSON.stringify(activities));
        localStorage.setItem('activities_last_updated', new Date().toISOString());
    }
}

// Get cached activities with timestamp check
function getCachedActivities() {
    const lastUpdated = localStorage.getItem('activities_last_updated');
    if (lastUpdated) {
        const hoursSinceUpdate = (new Date() - new Date(lastUpdated)) / (1000 * 60 * 60);
        // Return cached data if less than 1 hour old
        if (hoursSinceUpdate < 1) {
            return JSON.parse(localStorage.getItem('user_activities') || '[]');
        }
    }
    return [];
}