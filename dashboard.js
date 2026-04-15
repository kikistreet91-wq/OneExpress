/**
 * OneExpress Dashboard JavaScript
 * Handles dashboard statistics and recent shipments display
 */

// Load dashboard data on page load
window.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const user = requireAuth();
    if (user) {
        const welcomeEl = document.getElementById('welcomeName');
        if (welcomeEl) welcomeEl.textContent = user.role === 'admin' ? 'Admin' : 'Kurir';
        
        const userNameEl = document.getElementById('userName');
        if (userNameEl) userNameEl.textContent = user.role === 'admin' ? 'Admin' : 'Kurir';
        
        const avatarEl = document.getElementById('userAvatar');
        if (avatarEl) avatarEl.textContent = user.role === 'admin' ? 'A' : 'K';
    }

    // Add search listener for Header Search
    const headerSearch = document.querySelector('.header-search-box');
    if (headerSearch) {
        headerSearch.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const timeRange = document.getElementById('timeRangeFilter')?.value || 'all';
            loadRecentShipments(query, timeRange);
        });
    }

    // Add listener for Time Range Filter
    const timeFilter = document.getElementById('timeRangeFilter');
    if (timeFilter) {
        timeFilter.addEventListener('change', () => {
            refreshDashboard();
        });
    }

    // Add search listener for Table Search (if still present)
    const searchInput = document.getElementById('recentShipmentsSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const timeRange = document.getElementById('timeRangeFilter')?.value || 'all';
            loadRecentShipments(query, timeRange);
        });
    }

    refreshDashboard();
    initNotifications();
    loadLatestMessagesBrief();
    initBannerSlider();
});

/**
 * Load and display dashboard statistics including revenue
 */
function loadDashboardStats() {
    const timeRange = document.getElementById('timeRangeFilter')?.value || 'all';
    const shipments = getFilteredShipments(timeRange);

    // Calculate statistics
    const stats = {
        total: shipments.length,
        transit: shipments.filter(s => s.status === 'transit').length,
        delivered: shipments.filter(s => s.status === 'terkirim').length,
        pending: shipments.filter(s => s.status === 'pending').length,
        revenue: shipments.reduce((total, s) => {
            return total + (s.totalCost || 0);
        }, 0)
    };

    // Update stat cards
    if (document.getElementById('totalPackages')) document.getElementById('totalPackages').textContent = stats.total;
    if (document.getElementById('pendingPackages')) document.getElementById('pendingPackages').textContent = stats.pending;
    if (document.getElementById('transitPackages')) document.getElementById('transitPackages').textContent = stats.transit;
    if (document.getElementById('deliveredPackages')) document.getElementById('deliveredPackages').textContent = stats.delivered;

    // Update revenue if element exists
    const revenueEl = document.getElementById('totalRevenue');
    if (revenueEl) revenueEl.textContent = formatCurrency(stats.revenue);
}

/**
 * Filter shipments by time range
 */
function getFilteredShipments(range) {
    const allShipments = getShipments();
    if (range === 'all') return allShipments;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return allShipments.filter(s => {
        const shipDate = new Date(s.createdDate);
        if (range === 'today') {
            return shipDate >= startOfToday;
        } else if (range === 'week') {
            const startOfWeek = new Date(now);
            startOfWeek.setDate(now.getDate() - now.getDay());
            startOfWeek.setHours(0, 0, 0, 0);
            return shipDate >= startOfWeek;
        } else if (range === 'month') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            return shipDate >= startOfMonth;
        }
        return true;
    });
}

/**
 * Load and display recent shipments
 * @param {string} searchQuery - Optional search query
 * @param {string} timeRange - Optional time range filter
 */
function loadRecentShipments(searchQuery = '', timeRange = '') {
    if (!timeRange) {
        timeRange = document.getElementById('timeRangeFilter')?.value || 'all';
    }
    const shipments = getFilteredShipments(timeRange);
    let displayShipments = [];

    if (searchQuery) {
        // Filter by resi or destination
        displayShipments = shipments.filter(s => 
            s.resiNumber.toLowerCase().includes(searchQuery) || 
            s.destination.toLowerCase().includes(searchQuery)
        ).sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate)).slice(0, 10); // Show more matches
    } else {
        // Sort by date (newest first) and take top 5
        displayShipments = [...shipments]
            .sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate))
            .slice(0, 5);
    }

    const tbody = document.querySelector('#recentShipmentsTable tbody');

    if (!tbody) {
        console.error('Recent shipments table tbody not found');
        return;
    }

    if (displayShipments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; padding: 2rem; color: #6b7280;">
                    ${searchQuery ? 'Tidak ada hasil ditemukan' : 'Belum ada pengiriman'}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = displayShipments.map(shipment => {
        // Get the latest status from history or use base status
        const latestHistory = shipment.history && shipment.history.length > 0 
            ? shipment.history[shipment.history.length - 1] 
            : null;
        
        const trackingDisplay = latestHistory 
            ? `<div style="font-size: 0.85rem; font-weight: 500;">${latestHistory.status}</div><div style="font-size: 0.7rem; color: #64748b;">${latestHistory.date}</div>`
            : getStatusBadge(shipment.status);

        return `
            <tr onclick="viewShipmentDetail('${shipment.resiNumber}')" style="cursor: pointer;">
                <td><strong>${shipment.resiNumber}</strong></td>
                <td>
                    <div style="font-weight: 600; font-size: 0.85rem;">${shipment.senderCity || shipment.origin || '-'}</div>
                    <div style="font-size: 0.7rem; color: #64748b;">${[shipment.senderDistrict, shipment.senderSubDistrict].filter(Boolean).join(', ')}</div>
                </td>
                <td>
                    <div style="font-weight: 600; font-size: 0.85rem; color: var(--primary-blue);">${shipment.receiverCity || shipment.destination || '-'}</div>
                    <div style="font-size: 0.7rem; color: #64748b;">${[shipment.receiverDistrict, shipment.receiverSubDistrict].filter(Boolean).join(', ')}</div>
                </td>
                <td>${trackingDisplay}</td>
            </tr>
        `;

    }).join('');

}

/**
 * Get status badge HTML
 */
function getStatusBadge(status) {
    const statusConfig = {
        'pending': { label: 'Menunggu', color: '#92400e', bg: '#fef3c7' },
        'transit': { label: 'Dalam Perjalanan', color: '#1e40af', bg: '#dbeafe' },
        'terkirim': { label: 'Selesai', color: '#065f46', bg: '#d1fae5' }
    };

    const config = statusConfig[status] || statusConfig['pending'];

    return `<span class="status-badge" style="background: ${config.bg}; color: ${config.color};">
        ${config.label}
    </span>`;
}

/**
 * View shipment detail
 */
function viewShipmentDetail(resiNumber) {
    window.location.href = `detail-pengiriman.html?resi=${resiNumber}`;
}

/**
 * Filter by status (used when clicking stat cards)
 */
function filterByStatus(status) {
    localStorage.setItem('shipment_filter', status);
    window.location.href = 'operasional.html';
}

/**
 * Refresh dashboard data
 */
function refreshDashboard() {
    loadDashboardStats();
    loadRecentShipments();
}

// ===== NOTIFICATIONS LOGIC =====
function initNotifications() {
    const notifBtn = document.getElementById('notifBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    const notifBadge = document.getElementById('notifBadge');
    const unreadCountEl = document.getElementById('unreadCount');
    const notifList = document.getElementById('notifList');

    if (!notifBtn || !notifDropdown) return;

    // Toggle Dropdown
    notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notifDropdown.classList.toggle('active');
        renderNotifications();
    });

    // Close Dropdown on Click Outside
    document.addEventListener('click', () => {
        notifDropdown.classList.remove('active');
    });

    notifDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    // Initial Badge Update
    updateNotifBadge();

    // Re-check periodically
    setInterval(updateNotifBadge, 5000);

    function updateNotifBadge() {
        const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
        const msgUnread = messages.filter(m => !m.read).length;
        
        const shipments = getShipments();
        const emergencies = shipments.filter(s => s.status === 'darurat').length;

        const totalUnread = msgUnread + emergencies;

        if (totalUnread > 0) {
            notifBadge.textContent = totalUnread;
            notifBadge.style.display = 'block';
            
            if (emergencies > 0) {
                notifBadge.style.background = '#ef4444'; // Red for emergency
                unreadCountEl.textContent = `${emergencies} Darurat • ${msgUnread} Pesan`;
                unreadCountEl.style.color = '#ef4444';
                unreadCountEl.style.fontWeight = 'bold';
            } else {
                notifBadge.style.background = 'var(--accent-orange)';
                unreadCountEl.textContent = `${msgUnread} pesan baru`;
                unreadCountEl.style.color = '#64748b';
                unreadCountEl.style.fontWeight = 'normal';
            }
        } else {
            notifBadge.style.display = 'none';
            unreadCountEl.textContent = `Tidak ada pesan baru`;
        }
    }

    function renderNotifications() {
        const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
        const shipments = getShipments();
        const emergencies = shipments.filter(s => s.status === 'darurat');

        if (messages.length === 0 && emergencies.length === 0) {
            notifList.innerHTML = `
                <div class="notif-empty">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                    </svg>
                    <p>Belum ada pesan masuk</p>
                </div>
            `;
            return;
        }

        let html = '';

        // Add Emergencies first
        if (emergencies.length > 0) {
            html += emergencies.map(s => `
                <div class="notif-item unread" style="border-left: 4px solid #ef4444; background: #fff1f2;" onclick="window.location.href='operasional.html?view=assignment'">
                    <div class="notif-item-title" style="color: #be123c;">🚨 DARURAT: ${s.resiNumber}</div>
                    <div class="notif-item-msg" style="color: #991b1b;">
                        <strong>${s.emergencyReport?.type || 'Kendala Teknis'}:</strong> ${s.emergencyReport?.description || 'Membutuhkan bantuan segera.'}
                        <br><small>📍 ${s.emergencyReport?.location || 'Lokasi tidak diketahui'}</small>
                    </div>
                    <div class="notif-item-time" style="color: #e11d48; font-weight: 700;">TINDAK LANJUT SEGERA</div>
                </div>

            `).join('');
        }

        // Add Messages
        const sortedMessages = [...messages].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        html += sortedMessages.map(m => `
            <div class="notif-item ${!m.read ? 'unread' : ''}" onclick="markAsRead('${m.id}')">
                <div class="notif-item-title">${m.name} - ${m.subject}</div>
                <div class="notif-item-msg">${m.message}</div>
                <div class="notif-item-time">${formatDate(m.timestamp)}</div>
            </div>
        `).join('');

        // Add "See All" footer
        html += `
            <div style="padding: 0.75rem; text-align: center; border-top: 1px solid #e5e7eb; background: #f8fafc;">
                <a href="data-outlet.html?view=pesan" style="color: var(--primary-blue); text-decoration: none; font-size: 0.85rem; font-weight: 600; display: block;">Lihat Semua Pesan Customer</a>
            </div>
        `;

        notifList.innerHTML = html;
    }
}

function markAsRead(msgId) {
    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    const index = messages.findIndex(m => m.id === msgId);
    
    if (index !== -1) {
        const m = messages[index];
        
        if (!m.read) {
            messages[index].read = true;
            localStorage.setItem('oneexpress_messages', JSON.stringify(messages));
            
            // Refresh UI
            const unreadCount = messages.filter(msg => !msg.read).length;
            const notifBadge = document.getElementById('notifBadge');
            const unreadCountEl = document.getElementById('unreadCount');
            
            if (unreadCount > 0) {
                notifBadge.textContent = unreadCount;
            } else {
                notifBadge.style.display = 'none';
            }
            
            const notifList = document.getElementById('notifList');
            const items = notifList.querySelectorAll('.notif-item');
            items.forEach(item => {
                if (item.getAttribute('onclick').includes(msgId)) {
                    item.classList.remove('unread');
                }
            });
            
            unreadCountEl.textContent = unreadCount > 0 ? `${unreadCount} pesan baru` : 'Tidak ada pesan baru';
        }
        
        // Show detail modal
        const modal = document.getElementById('msgModal');
        const modalBody = document.getElementById('msgModalBody');
        const modalFooter = document.getElementById('msgModalFooter');
        
        modalBody.innerHTML = `
            <div class="msg-info-row">
                <span class="msg-info-label">Pengirim</span>
                <span class="msg-info-value">${m.name}</span>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="msg-info-row">
                    <span class="msg-info-label">Email</span>
                    <span class="msg-info-value">${m.email}</span>
                </div>
                <div class="msg-info-row">
                    <span class="msg-info-label">Telepon</span>
                    <span class="msg-info-value">${m.phone}</span>
                </div>
            </div>
            <div class="msg-info-row">
                <span class="msg-info-label">Subjek</span>
                <span class="msg-info-value" style="font-weight: 700; color: var(--primary-blue);">${m.subject}</span>
            </div>
            <div class="msg-info-row">
                <span class="msg-info-label">Waktu</span>
                <span class="msg-info-value">${formatDate(m.timestamp)}</span>
            </div>
            <div class="msg-info-row">
                <span class="msg-info-label">Pesan</span>
                <div class="msg-content-box">${m.message}</div>
            </div>
        `;

        // Format phone for WA (remove non-digits, replace leading 0 with 62)
        let waPhone = m.phone.replace(/\D/g, '');
        if (waPhone.startsWith('0')) waPhone = '62' + waPhone.substring(1);

        modalFooter.innerHTML = `
            <a href="https://wa.me/${waPhone}?text=Halo ${m.name}, saya dari Admin OneExpress ingin membalas pesan Anda mengenai: ${m.subject}" target="_blank" class="btn-reply-wa">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-7.6-13a8.38 8.38 0 0 1 3.8.9L21 3z"/></svg>
                Balas via WA
            </a>
            <a href="mailto:${m.email}?subject=Balasan Pesan OneExpress: ${m.subject}&body=Halo ${m.name},%0D%0A%0D%0A" class="btn-reply-email">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                Balas via Email
            </a>
        `;

        modal.style.display = 'block';
    }
}

function closeMsgModal() {
    const modal = document.getElementById('msgModal');
    if (modal) modal.style.display = 'none';
}

// Close Modal on Click Outside
window.addEventListener('click', (e) => {
    const modal = document.getElementById('msgModal');
    if (e.target === modal) {
        closeMsgModal();
    }
});

function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('id-ID', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function loadLatestMessagesBrief() {
    const container = document.getElementById('latestMessagesBrief');
    if (!container) return;

    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    if (messages.length === 0) {
        container.innerHTML = '<p style="color: #64748b; font-size: 0.85rem; text-align: center; margin-top: 2rem;">Belum ada pesan masuk.</p>';
        return;
    }

    const latest = [...messages]
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 3);

    container.innerHTML = latest.map(m => `
        <div style="padding: 1rem; border-bottom: 1px solid #f1f5f9; cursor: pointer;" onclick="markAsRead('${m.id}')">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                <span style="font-weight: 700; font-size: 0.85rem; color: #1a3a52;">${m.name}</span>
                <span style="font-size: 0.75rem; color: #94a3b8;">${formatDate(m.timestamp)}</span>
            </div>
            <div style="font-size: 0.8rem; color: #64748b; line-height: 1.4; word-wrap: break-word; overflow-wrap: break-word; white-space: normal;">
                ${m.message}
            </div>

        </div>
    `).join('');
}

function initBannerSlider() {
    const slides = document.querySelectorAll('.banner-slide');
    const dots = document.querySelectorAll('.dot');
    if (slides.length <= 1) return;

    let currentSlide = 0;

    setInterval(() => {
        // Remove active from current
        slides[currentSlide].classList.remove('active');
        if (dots[currentSlide]) dots[currentSlide].classList.remove('active');

        // Increment
        currentSlide = (currentSlide + 1) % slides.length;

        // Add active to new
        slides[currentSlide].classList.add('active');
        if (dots[currentSlide]) dots[currentSlide].classList.add('active');
    }, 5000);
}
