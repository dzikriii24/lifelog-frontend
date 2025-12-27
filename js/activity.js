// Mood mapping for display
const moodEmoji = {
    'senang': '😄',
    'netral': '😐',
    'capek': '😴',
    'sedih': '😔',
    'stres': '😡'
};

const moodLabels = {
    'senang': 'Senang',
    'netral': 'Netral',
    'capek': 'Capek',
    'sedih': 'Sedih',
    'stres': 'Stres'
};

// Category icons
const categoryIcons = {
    'belajar': 'fas fa-book text-purple-500',
    'kerja': 'fas fa-briefcase text-blue-500',
    'olahraga': 'fas fa-running text-green-500',
    'santai': 'fas fa-couch text-yellow-500',
    'lainnya': 'fas fa-ellipsis-h text-gray-500'
};

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Format time
function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Render activity card
function renderActivityCard(activity) {
    return `
        <div class="border rounded-lg p-4 hover:shadow-md transition-shadow" data-id="${activity.id}">
            <div class="flex justify-between items-start">
                <div class="flex items-start space-x-3">
                    <div class="mt-1">
                        <i class="${categoryIcons[activity.category]} text-lg"></i>
                    </div>
                    <div>
                        <h3 class="font-medium">${activity.title}</h3>
                        <div class="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                            <span class="flex items-center">
                                <span class="mr-1">${moodEmoji[activity.mood]}</span>
                                ${moodLabels[activity.mood]}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-bolt mr-1 ${activity.energy >= 4 ? 'text-green-500' : activity.energy >= 3 ? 'text-yellow-500' : 'text-red-500'}"></i>
                                ${activity.energy}/5
                            </span>
                            <span>${formatTime(activity.created_at)}</span>
                        </div>
                        ${activity.note ? `
                            <p class="mt-2 text-gray-700 text-sm bg-gray-50 p-2 rounded">${activity.note}</p>
                        ` : ''}
                    </div>
                </div>
                <div class="flex space-x-2">
                    <button class="edit-btn p-2 text-blue-500 hover:bg-blue-50 rounded-lg" 
                            onclick="editActivity(${activity.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-btn p-2 text-red-500 hover:bg-red-50 rounded-lg" 
                            onclick="deleteActivity(${activity.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Load and display activities
async function loadActivities() {
    try {
        const response = await ActivityAPI.getAll();
        const activities = response.data;
        
        if (activities.length === 0) {
            document.getElementById('activitiesList').innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-clipboard-list text-4xl mb-2"></i>
                    <p>Belum ada aktivitas hari ini</p>
                </div>
            `;
            return;
        }
        
        document.getElementById('activitiesList').innerHTML = activities.map(renderActivityCard).join('');
    } catch (error) {
        showToast('Gagal memuat aktivitas', 'error');
        console.error('Error loading activities:', error);
    }
}

// Load dashboard summary
async function loadDashboardSummary() {
    try {
        const response = await ActivityAPI.getSummary();
        const data = response.data;
        
        document.getElementById('totalActivities').textContent = data.total_activities;
        document.getElementById('dominantMood').textContent = data.dominant_mood ? moodLabels[data.dominant_mood] + ' ' + moodEmoji[data.dominant_mood] : '-';
        document.getElementById('averageEnergy').textContent = data.average_energy ? data.average_energy.toFixed(1) : '0';
        
        // Update chart if exists
        if (window.moodChart) {
            updateMoodChart(data.recent_activities);
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Add new activity
async function addActivity(activityData) {
    try {
        await ActivityAPI.create(activityData);
        showToast('Aktivitas berhasil ditambahkan!');
        
        // Reload activities and dashboard
        await Promise.all([
            loadActivities(),
            loadDashboardSummary()
        ]);
        
        // Reset form
        document.getElementById('activityForm').reset();
        
        // Set default values
        document.querySelector('input[name="category"][value="belajar"]').checked = true;
        document.querySelector('input[name="mood"][value="netral"]').checked = true;
        document.querySelector('input[name="energy"][value="3"]').checked = true;
    } catch (error) {
        showToast(error.message || 'Gagal menambahkan aktivitas', 'error');
    }
}

// Edit activity
window.editActivity = async function(id) {
    try {
        const response = await ActivityAPI.getById(id);
        const activity = response.data;
        
        // Fill edit form
        document.getElementById('editId').value = activity.id;
        document.getElementById('editTitle').value = activity.title;
        document.getElementById('editCategory').value = activity.category;
        document.getElementById('editMood').value = activity.mood;
        document.getElementById('editEnergy').value = activity.energy;
        document.getElementById('editNote').value = activity.note || '';
        
        // Show modal
        document.getElementById('editModal').classList.remove('hidden');
    } catch (error) {
        showToast('Gagal memuat data aktivitas', 'error');
    }
};

// Delete activity
window.deleteActivity = async function(id) {
    if (confirm('Apakah Anda yakin ingin menghapus aktivitas ini?')) {
        try {
            await ActivityAPI.delete(id);
            showToast('Aktivitas berhasil dihapus!');
            
            // Reload activities and dashboard
            await Promise.all([
                loadActivities(),
                loadDashboardSummary()
            ]);
        } catch (error) {
            showToast('Gagal menghapus aktivitas', 'error');
        }
    }
};

// Initialize chart
function initMoodChart() {
    const ctx = document.getElementById('moodChart').getContext('2d');
    
    window.moodChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
            datasets: [{
                label: 'Mood Score',
                data: [0, 0, 0, 0, 0, 0, 0],
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 5
                }
            }
        }
    });
}

// Update chart data
function updateMoodChart(activities) {
    if (!window.moodChart) return;
    
    // For now, use energy as mood score (simplified)
    const moodScores = [0, 0, 0, 0, 0, 0, 0];
    
    activities.forEach(activity => {
        const dayIndex = new Date(activity.created_at).getDay(); // 0-6
        moodScores[dayIndex] = Math.max(moodScores[dayIndex], activity.energy);
    });
    
    window.moodChart.data.datasets[0].data = moodScores;
    window.moodChart.update();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Set current date
    document.getElementById('currentDate').textContent = formatDate(new Date());
    
    // Load initial data
    loadActivities();
    loadDashboardSummary();
    initMoodChart();
    
    // Form submission
    document.getElementById('activityForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = document.getElementById('activityTitle').value;
        const category = document.querySelector('input[name="category"]:checked')?.value;
        const mood = document.querySelector('input[name="mood"]:checked')?.value;
        const energy = document.querySelector('input[name="energy"]:checked')?.value;
        const note = document.getElementById('activityNote').value;
        
        if (!title || !category || !mood || !energy) {
            showToast('Harap isi semua field yang wajib!', 'error');
            return;
        }
        
        const activityData = {
            title: title,
            category: category,
            mood: mood,
            energy: parseInt(energy),
            note: note,
            activity_date: new Date().toISOString().split('T')[0]
        };
        
        await addActivity(activityData);
    });
    
    // Edit form submission
    document.getElementById('editForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('editId').value;
        const activityData = {
            title: document.getElementById('editTitle').value,
            category: document.getElementById('editCategory').value,
            mood: document.getElementById('editMood').value,
            energy: parseInt(document.getElementById('editEnergy').value),
            note: document.getElementById('editNote').value,
            activity_date: new Date().toISOString().split('T')[0]
        };
        
        try {
            await ActivityAPI.update(id, activityData);
            showToast('Aktivitas berhasil diperbarui!');
            
            // Close modal
            document.getElementById('editModal').classList.add('hidden');
            
            // Reload data
            await Promise.all([
                loadActivities(),
                loadDashboardSummary()
            ]);
        } catch (error) {
            showToast('Gagal memperbarui aktivitas', 'error');
        }
    });
    
    // Cancel edit
    document.getElementById('cancelEdit').addEventListener('click', () => {
        document.getElementById('editModal').classList.add('hidden');
    });
    
    // Close modal on outside click
    document.getElementById('editModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('editModal')) {
            document.getElementById('editModal').classList.add('hidden');
        }
    });
    
    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', () => {
        loadActivities();
        loadDashboardSummary();
        showToast('Data diperbarui');
    });
    
    // Add visual feedback for radio buttons
    document.querySelectorAll('input[name="category"]').forEach(radio => {
        radio.addEventListener('change', function() {
            document.querySelectorAll('#categoryContainer label').forEach(label => {
                label.classList.remove('bg-blue-50', 'border-blue-500');
            });
            if (this.checked) {
                this.closest('label').classList.add('bg-blue-50', 'border-blue-500');
            }
        });
    });
    
    document.querySelectorAll('input[name="mood"]').forEach(radio => {
        radio.addEventListener('change', function() {
            document.querySelectorAll('#moodContainer label').forEach(label => {
                label.classList.remove('bg-blue-50', 'border-blue-500');
            });
            if (this.checked) {
                this.closest('label').classList.add('bg-blue-50', 'border-blue-500');
            }
        });
    });
    
    document.querySelectorAll('input[name="energy"]').forEach(radio => {
        radio.addEventListener('change', function() {
            document.querySelectorAll('#energyContainer div').forEach(div => {
                div.classList.remove('bg-green-500', 'text-white');
                div.classList.add('hover:bg-gray-50');
            });
            if (this.checked) {
                this.nextElementSibling.querySelector('div').classList.add('bg-green-500', 'text-white');
                this.nextElementSibling.querySelector('div').classList.remove('hover:bg-gray-50');
            }
        });
    });
    
    // Set initial visual states
    document.querySelector('input[name="category"][value="belajar"]').checked = true;
    document.querySelector('input[name="category"][value="belajar"]').closest('label').classList.add('bg-blue-50', 'border-blue-500');
    
    document.querySelector('input[name="mood"][value="netral"]').checked = true;
    document.querySelector('input[name="mood"][value="netral"]').closest('label').classList.add('bg-blue-50', 'border-blue-500');
    
    document.querySelector('input[name="energy"][value="3"]').checked = true;
    document.querySelector('input[name="energy"][value="3"]').nextElementSibling.querySelector('div').classList.add('bg-green-500', 'text-white');
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        loadDashboardSummary();
    }, 30000);
});