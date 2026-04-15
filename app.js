// ===== AUTHENTICATION & SESSION MANAGEMENT =====
const AUTH_STORAGE_KEY = 'oneexpress_auth';

// User credentials (loaded from localStorage if exists)
const getAdminCredentials = () => {
    const creds = JSON.parse(localStorage.getItem('oneexpress_admin_creds') || '{"username": "admin", "password": "admin123"}');
    return {
        [creds.username]: { username: creds.username, password: creds.password, role: 'admin' }
    };
};

async function handleLogin(event) {
    event.preventDefault();
    const USERS = getAdminCredentials();

    const role = document.getElementById('loginRole').value;
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    let user = null;

    // 1. Check Hardcoded USERS (Admin)
    const existingUser = USERS[username];
    if (existingUser && existingUser.password === password) {
        user = existingUser;
    } 
    // 2. Check Couriers dynamically from data-manager
    else if (password === '123' && typeof getKurirsData === 'function') {
        // Ensure data exists (especially for first-time visits)
        if (typeof fetchCities === 'function') {
            await fetchCities();
        }
        
        const kurirs = getKurirsData();
        const kurirMatch = kurirs.find(k => k.id === username);
        if (kurirMatch) {
            user = {
                username: kurirMatch.id,
                name: kurirMatch.name,
                role: 'kurir'
            };
        }
    }

    // Validate role match if selected
    if (user && (user.role === role || role === '')) {
        // Store session
        const session = {
            username: user.username,
            name: user.name || user.username,
            role: user.role,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));

        // Submit button loading state (optional)
        const btn = event.target.querySelector('button');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Memproses...';
        }

        // Redirect based on role
        setTimeout(() => {
            if (user.role === 'kurir') {
                window.location.href = 'kurir-dashboard.html';
            } else {
                window.location.href = 'dashboard.html';
            }
        }, 500);
    } else {
        alert('Username atau password salah!');
    }
}

function logout() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    window.location.href = 'index.html';
}

function getCurrentUser() {
    const session = localStorage.getItem(AUTH_STORAGE_KEY);
    return session ? JSON.parse(session) : null;
}

function requireAuth() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'index.html';
        return null;
    }
    return user;
}

function requireRole(allowedRoles) {
    const user = requireAuth();
    if (!user) return false;

    if (!allowedRoles.includes(user.role)) {
        alert('Anda tidak memiliki akses ke halaman ini!');
        // Redirect to appropriate dashboard
        if (user.role === 'kurir') {
            window.location.href = 'kurir-dashboard.html';
        } else {
            window.location.href = 'dashboard.html';
        }
        return false;
    }
    return user; // Return user object for convenience
}

// ===== MODAL FUNCTIONS =====
function openLoginModal() {
    document.getElementById('loginModal').style.display = 'block';
}

function closeLoginModal() {
    document.getElementById('loginModal').style.display = 'none';
}

function openRegisterModal() {
    alert('Fitur registrasi akan segera hadir. Silakan hubungi admin untuk membuat akun.');
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('loginModal');
    if (event.target === modal) {
        closeLoginModal();
    }
}

// ===== CONTACT FORM =====
function handleContactForm(event) {
    event.preventDefault();

    const formData = {
        id: 'MSG-' + Date.now(),
        name: document.getElementById('name').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        subject: document.getElementById('subject').value,
        message: document.getElementById('message').value,
        timestamp: new Date().toISOString(),
        read: false
    };

    // Store in localStorage for admin to see
    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    messages.push(formData);
    localStorage.setItem('oneexpress_messages', JSON.stringify(messages));

    // Show success message
    alert('Terima kasih! Pesan Anda telah dikirim. Admin kami akan segera melihat pesan Anda.');
    event.target.reset();
}

// ===== PACKAGE TRACKING =====
function trackPackage() {
    const resiNumber = document.getElementById('resiSearch').value.trim();

    if (!resiNumber) {
        alert('Silakan masukkan nomor resi!');
        return;
    }

    // Redirect to tracking page
    window.location.href = `informasi-paket.html?resi=${encodeURIComponent(resiNumber)}`;
}

// ===== UTILITY FUNCTIONS =====
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

function generateResiNumber() {
    const prefix = 'OEX';
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${prefix}${timestamp}${random}`;
}

// ===== SHIPMENT STORAGE HELPERS =====
const SHIPMENTS_STORAGE_KEY = 'oneexpress_shipments';

function getShipments() {
    const data = localStorage.getItem(SHIPMENTS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveShipments(shipments) {
    localStorage.setItem(SHIPMENTS_STORAGE_KEY, JSON.stringify(shipments));
}

function saveShipment(shipment) {
    const shipments = getShipments();
    shipments.push(shipment);
    saveShipments(shipments);
}

function addTrackingUpdate(resiNumber, status, location, recipient = null) {
    const shipments = getShipments();
    const index = shipments.findIndex(s => s.resiNumber === resiNumber);
    
    if (index !== -1) {
        if (!shipments[index].history) {
            shipments[index].history = [];
        }
        
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 16).replace('T', ' ');
        
        shipments[index].history.push({
            date: dateStr,
            status: status,
            location: location,
            recipient: recipient
        });
        
        saveShipments(shipments);
        return true;
    }
    return false;
}

// ===== NOTIFICATION SYSTEM =====

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(26, 58, 82, 0.1);
        z-index: 3000;
        animation: slideInRight 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
if (!document.getElementById('notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(400px);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}
