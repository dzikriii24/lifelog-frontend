const API_BASE_URL = 'https://lifelog-backend-07v9.onrender.com/api';

// Generic fetch function dengan error handling lebih baik
// Generic fetch function dengan token

let activeRequests = 0;

function showLoading(show = true) {
    if (show) activeRequests++;
    else activeRequests = Math.max(0, activeRequests - 1);
    
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.toggle('hidden', activeRequests === 0);
    }
}


async function fetchAPI(endpoint, options = {}) {
    const url = `https://lifelog-backend-07v9.onrender.com/api${endpoint}`;
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
        mode: 'cors'
    };
    
    // Add token if exists
    const token = localStorage.getItem('token');
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        ...defaultOptions,
        ...options,
    };
    
    try {
        showLoading(true);
        console.log(`Fetching: ${url}`);
        const response = await fetch(url, config);
        
        // Handle unauthorized (token expired)
        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'login.html';
            return;
        }
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`HTTP ${response.status}: ${errorText}`);
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API Error:', error);
        showToast('Failed to connect to server', 'error');
        throw error;
    } finally {
        showLoading(false);
    }
}

// Activity API Functions
// Activity API Functions
// Activity API Functions
const ActivityAPI = {
    getAll: async () => {
        try {
            return await fetchAPI('/activities');
        } catch (error) {
            console.error('Error fetching activities:', error);
            return { success: false, data: [], message: error.message };
        }
    },
    
    getById: async (id) => {
        try {
            return await fetchAPI(`/activities/${id}`);
        } catch (error) {
            return { success: false, data: null, message: error.message };
        }
    },
    
    create: async (activityData) => {
        try {
            return await fetchAPI('/activities', {
                method: 'POST',
                body: JSON.stringify(activityData)
            });
        } catch (error) {
            return { success: false, data: null, message: error.message };
        }
    },
    
    update: async (id, activityData) => {
        try {
            return await fetchAPI(`/activities/${id}`, {
                method: 'PUT',
                body: JSON.stringify(activityData)
            });
        } catch (error) {
            return { success: false, data: null, message: error.message };
        }
    },
    
    delete: async (id) => {
        try {
            return await fetchAPI(`/activities/${id}`, {
                method: 'DELETE'
            });
        } catch (error) {
            return { success: false, data: null, message: error.message };
        }
    },
    
    getSummary: async () => {
        try {
            return await fetchAPI('/activities/summary');
        } catch (error) {
            console.error('Error fetching summary:', error);
            return { 
                success: false, 
                data: {
                    total_activities: 0,
                    dominant_mood: null,
                    average_energy: 0,
                    recent_activities: []
                }, 
                message: error.message 
            };
        }
    },
    
    // NEW: Get analytics data
    getAnalytics: async () => {
        try {
            return await fetchAPI('/activities/analytics');
        } catch (error) {
            console.error('Error fetching analytics:', error);
            return { 
                success: false, 
                data: null, 
                message: error.message 
            };
        }
    }
};

// Utility function to show toast notifications
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    
    // Set color based on type
    if (type === 'error') {
        toast.classList.remove('bg-green-500');
        toast.classList.add('bg-red-500');
    } else {
        toast.classList.remove('bg-red-500');
        toast.classList.add('bg-green-500');
    }
    
    // Show toast
    toast.classList.remove('hidden');
    toast.classList.remove('translate-y-full');
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('translate-y-full');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 300);
    }, 3000);
}