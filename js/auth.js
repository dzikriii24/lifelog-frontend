// Auth API functions
const AuthAPI = {
    register: async (userData) => {
        const response = await fetch('https://lifelog-backend-07v9.onrender.com/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Registration failed');
        return data;
    },
    
    login: async (credentials) => {
        const response = await fetch('https://lifelog-backend-07v9.onrender.com/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials)
        });
        
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Login failed');
        return data;
    },
    
    getProfile: async () => {
        const token = localStorage.getItem('token');
        if (!token) return null;
        
        const response = await fetch('https://lifelog-backend-07v9.onrender.com/api/auth/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            return null;
        }
        
        return await response.json();
    },
    
    // Tambahkan fungsi checkAuth
    checkAuth: async () => {
        const token = localStorage.getItem('token');
        if (!token) return { success: false };
        
        try {
            const response = await fetch('https://lifelog-backend-07v9.onrender.com/api/check-auth', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                return { success: false };
            }
            
            return await response.json();
        } catch (error) {
            return { success: false };
        }
    }
};

// Utility functions
function showMessage(elementId, message, isError = true) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.classList.remove('hidden');
        element.classList.remove(isError ? 'bg-green-100' : 'bg-red-100');
        element.classList.remove(isError ? 'text-green-700' : 'text-red-700');
        element.classList.add(isError ? 'bg-red-100' : 'bg-green-100');
        element.classList.add(isError ? 'text-red-700' : 'text-green-700');
    }
}

function hideMessage(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.classList.add('hidden');
    }
}

// Login Page
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        hideMessage('errorMessage');
        
        try {
            const response = await AuthAPI.login({ email, password });
            
            // Save token and user data
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('user', JSON.stringify(response.data.user));
            
            // Show success message
            showMessage('errorMessage', 'Login successful! Redirecting...', false);
            
            // Redirect to dashboard after 1 second
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (error) {
            showMessage('errorMessage', error.message);
        }
    });
}

// Register Page
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        hideMessage('errorMessage');
        hideMessage('successMessage');
        
        // Validation
        if (password !== confirmPassword) {
            showMessage('errorMessage', 'Password tidak cocok');
            return;
        }
        
        if (password.length < 6) {
            showMessage('errorMessage', 'Password minimal 6 karakter');
            return;
        }
        
        try {
            const response = await AuthAPI.register({ name, email, password });
            
            showMessage('successMessage', 'Registrasi berhasil! Auto login...', false);
            
            // Auto login after registration
            setTimeout(async () => {
                try {
                    const loginResponse = await AuthAPI.login({ email, password });
                    
                    localStorage.setItem('token', loginResponse.data.token);
                    localStorage.setItem('user', JSON.stringify(loginResponse.data.user));
                    
                    showMessage('successMessage', 'Login berhasil! Redirecting...', false);
                    
                    // Redirect to dashboard
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 1000);
                    
                } catch (loginError) {
                    showMessage('errorMessage', 'Auto login failed. Please login manually.');
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 2000);
                }
            }, 1000);
            
        } catch (error) {
            showMessage('errorMessage', error.message);
        }
    });
}

// Check if user is logged in (for protected pages)
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        // Redirect to login if not authenticated
        const currentPage = window.location.pathname.split('/').pop();
        const protectedPages = ['dashboard.html', 'profile.html', 'activities.html', 'analytics.html'];
        
        if (protectedPages.includes(currentPage)) {
            window.location.href = 'login.html';
            return false;
        }
    } else {
        // If logged in and on login/register page, redirect to dashboard
        const currentPage = window.location.pathname.split('/').pop();
        if (currentPage === 'login.html' || currentPage === 'register.html') {
            window.location.href = 'dashboard.html';
        }
    }
    
    return true;
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Update user info in UI
function updateUserInfo() {
    const user = getCurrentUser();
    if (user) {
        // Update elements with user info
        const elements = {
            'userName': user.name,
            'userEmail': user.email,
            'userFirstName': user.name.split(' ')[0],
            'userInitial': user.name.charAt(0).toUpperCase()
        };
        
        for (const [id, value] of Object.entries(elements)) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        }
    }
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check auth for protected pages
    checkAuth();
    
    // Update user info if logged in
    updateUserInfo();
    
    // Add logout event listeners
    const logoutButtons = document.querySelectorAll('#logoutBtn, #logoutBtnSidebar');
    logoutButtons.forEach(btn => {
        if (btn) {
            btn.addEventListener('click', logout);
        }
    });
    
    // Sidebar toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    const closeSidebar = document.getElementById('closeSidebar');
    const mobileSidebar = document.getElementById('mobileSidebar');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            mobileSidebar.classList.remove('hidden');
        });
    }
    
    if (closeSidebar) {
        closeSidebar.addEventListener('click', () => {
            mobileSidebar.classList.add('hidden');
        });
    }
    
    // Close sidebar when clicking outside
    if (mobileSidebar) {
        mobileSidebar.addEventListener('click', (e) => {
            if (e.target === mobileSidebar) {
                mobileSidebar.classList.add('hidden');
            }
        });
    }
});