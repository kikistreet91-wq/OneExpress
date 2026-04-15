/**
 * Data Manager for OneExpress
 * Handles mock data generation and rendering for the Data section
 */

let INDONESIAN_CITIES = []; // Will be populated dynamically

const CURRIERS_PER_OUTLET = 5;

// Fetch all cities from API
async function fetchCities() {
    if (INDONESIAN_CITIES.length > 0) return INDONESIAN_CITIES;
    
    const cached = localStorage.getItem('oneexpress_all_cities');
    if (cached) {
        INDONESIAN_CITIES = JSON.parse(cached);
        return INDONESIAN_CITIES;
    }

    try {
        // Show loading state could be handled in render functions
        const provincesResp = await fetch('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json');
        const provinces = await provincesResp.json();
        
        let allCities = [];
        // Fetch in parallel for speed
        const cityPromises = provinces.map(prov => 
            fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${prov.id}.json`)
            .then(res => res.json())
            .then(cities => cities.map(c => ({ 
                city: c.name.replace('KABUPATEN ', '').replace('KOTA ', ''), 
                fullName: c.name,
                province: prov.name 
            })))
        );
        
        const results = await Promise.all(cityPromises);
        allCities = results.flat();
        
        // Sort alphabetically
        allCities.sort((a, b) => a.city.localeCompare(b.city));
        
        INDONESIAN_CITIES = allCities;
        localStorage.setItem('oneexpress_all_cities', JSON.stringify(allCities));
        return allCities;
    } catch (e) {
        console.error("Failed to fetch cities:", e);
        // Fallback to a few cities if API fails
        INDONESIAN_CITIES = [
            { city: "Jakarta", province: "DKI Jakarta" },
            { city: "Surabaya", province: "Jawa Timur" },
            { city: "Bandung", province: "Jawa Barat" },
            { city: "Medan", province: "Sumatera Utara" }
        ];
        return INDONESIAN_CITIES;
    }
}

// Generate Outlets Data
function getOutletsData() {
    return INDONESIAN_CITIES.map((item, index) => ({
        id: `OUT-${(index + 1).toString().padStart(3, '0')}`,
        name: `OneExpress ${item.city}`,
        address: `Jl. Utama No. ${index + 1}, ${item.fullName || item.city}`,
        phone: `0${Math.floor(Math.random() * 100 + 20) }-${555000 + index}`,
        owner: `Owner ${item.city}`,
        city: item.city,
        province: item.province,
        kurirCount: CURRIERS_PER_OUTLET
    }));
}

// Generate Kurirs Data
function fetchKurirsData() {
    const outlets = getOutletsData();
    const kurirs = [];
    
    outlets.forEach(outlet => {
        for (let i = 1; i <= CURRIERS_PER_OUTLET; i++) {
            const firstName = ["Budi", "Andi", "Siti", "Agus", "Rina", "Dedi", "Maya", "Eko", "Lia", "Dani"];
            const lastName = ["Santoso", "Wijaya", "Rahayu", "Kusuma", "Pratama", "Larasati", "Purnomo", "Sari", "Hidayat", "Saputra"];
            
            const randomFirst = firstName[Math.floor(Math.random() * firstName.length)];
            const randomLast = lastName[Math.floor(Math.random() * lastName.length)];
            const kurirName = `${randomFirst} ${randomLast}`;
            const idNumber = outlet.id.split('-')[1] + i.toString().padStart(2, '0');
            const city = outlet.city;

            kurirs.push({
                id: `KRR-${idNumber}`,
                name: kurirName + ` (${city})`,
                shortName: kurirName,
                gender: Math.random() > 0.5 ? 'Laki-laki' : 'Perempuan',
                dob: `${Math.floor(1980 + Math.random() * 25)}-${Math.floor(1 + Math.random() * 12).toString().padStart(2, '0')}-${Math.floor(1 + Math.random() * 28).toString().padStart(2, '0')}`,
                address: `Jl. Melati No. ${Math.floor(Math.random() * 100)}, ${city}`,
                phone: `08${Math.floor(10 + Math.random() * 80)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
                email: `${randomFirst.toLowerCase()}.${randomLast.toLowerCase()}@oneexpress.com`,
                
                // Account
                username: `${randomFirst.toLowerCase()}${idNumber}`,
                password: `pass${idNumber}`,
                role: 'Kurir',
                accountStatus: 'Nonaktif', // Default nonaktif sebelum penugasan

                // Operational
                outlet: outlet.name,
                outletCity: city,
                area: `Wilayah ${city} ${i % 2 === 0 ? 'Utara' : 'Selatan'}`,
                vehicleType: i % 3 === 0 ? 'Mobil' : 'Motor',
                vehiclePlate: `${city.charAt(0).toUpperCase()} ${Math.floor(1000 + Math.random() * 8000)} ${String.fromCharCode(65 + Math.random() * 26)}${String.fromCharCode(65 + Math.random() * 26)}`,
                capacity: i % 3 === 0 ? '500kg' : '30kg',
                services: ['Ekonomi', 'Reguler', 'Express', 'Same Day'],
                
                // Status
                status: 'Offline', // Default offline sebelum penugasan
                currentPackages: 0,
                lastGPS: 'Belum Terdeteksi',

                // Performance
                totalSent: 0, // Kosongkan data kinerja
                successCount: 0,
                failedCount: 0,
                avgDeliveryTime: '0 Jam',
                deliveries: 0, // Kosongkan data pengiriman
                rating: 0 // Kosongkan data rating
            });
        }
    });
    
    return kurirs;
}

// Singleton for kurirs to avoid re-generating
let ALL_KURIRS_CACHE = null;
const KURIRS_STORAGE_KEY = 'oneexpress_kurirs';

function getKurirsData() {
    if (ALL_KURIRS_CACHE) return ALL_KURIRS_CACHE;
    
    const cached = localStorage.getItem(KURIRS_STORAGE_KEY);
    if (cached) {
        ALL_KURIRS_CACHE = JSON.parse(cached);
        
        return ALL_KURIRS_CACHE;
    }
    
    // If no cache, generate and save
    ALL_KURIRS_CACHE = fetchKurirsData();
    saveKurirsData(ALL_KURIRS_CACHE);
    return ALL_KURIRS_CACHE;
}

function saveKurirsData(kurirs) {
    ALL_KURIRS_CACHE = kurirs;
    localStorage.setItem(KURIRS_STORAGE_KEY, JSON.stringify(kurirs));
}

function updateKurirStatus(kurirId, status, accountStatus = null) {
    const kurirs = getKurirsData();
    const index = kurirs.findIndex(k => k.id === kurirId);
    if (index !== -1) {
        kurirs[index].status = status;
        if (accountStatus) kurirs[index].accountStatus = accountStatus;
        saveKurirsData(kurirs);
        return true;
    }
    return false;
}

/**
 * Automate courier status based on active shipments.
 * If 0 active packages -> Offline
 * If > 0 active packages -> Sedang Mengantar
 */
function syncCourierOperationalStatus() {
    const kurirs = getKurirsData();
    const shipments = typeof getShipments === 'function' ? getShipments() : [];
    
    let changed = false;
    
    kurirs.forEach((k, idx) => {
        const activePackages = shipments.filter(s => 
            s.courier === k.id && 
            s.status !== 'terkirim' && 
            s.status !== 'cancel'
        ).length;
        
        const oldStatus = k.status;
        const oldPackages = k.currentPackages;
        
        // Update package count
        kurirs[idx].currentPackages = activePackages;
        
        // Update status
        if (activePackages === 0) {
            // No packages = Offline
            if (oldStatus !== 'Offline') {
                kurirs[idx].status = 'Offline';
                changed = true;
            }
        } else {
            // Has packages = Sedang Mengantar
            if (oldStatus !== 'Sedang Mengantar') {
                kurirs[idx].status = 'Sedang Mengantar';
                changed = true;
            }
        }
        
        if (oldPackages !== activePackages) changed = true;
    });
    
    if (changed) {
        saveKurirsData(kurirs);
    }
    
    return changed;
}

// Get Shipments Data (from app.js utilities or mock)
function getShipmentsData() {
    const shipments = typeof getShipments === 'function' ? getShipments() : [];
    
    // Start with empty data if no real shipments exist
    if (shipments.length === 0) {
        return [];
    }
    
    return shipments.map(s => ({
        // Identitas
        resiNumber: s.resiNumber,
        createdDate: s.createdDate,
        status: s.status,

        // Pengirim
        senderName: s.sender ? s.sender.name : '-',
        senderPhone: s.sender ? s.sender.phone : '-',
        senderAddress: s.sender ? s.sender.address : '-',
        senderCity: s.senderCity || s.origin || '-',
        senderDistrict: s.senderDistrict || '-',
        senderSubDistrict: s.senderSubDistrict || '-',
        senderProvince: s.senderProvince || '-',

        // Penerima
        receiverName: s.receiver ? s.receiver.name : '-',
        receiverPhone: s.receiver ? s.receiver.phone : '-',
        receiverAddress: s.receiver ? s.receiver.address : '-',
        receiverCity: s.receiverCity || s.destination || '-',
        receiverDistrict: s.receiverDistrict || '-',
        receiverSubDistrict: s.receiverSubDistrict || '-',
        receiverProvince: s.receiverProvince || '-',

        // Rute
        origin: s.origin || s.senderCity || '-',
        destination: s.destination || s.receiverCity || '-',
        outlet: s.senderCity ? `OneExpress ${s.senderCity}` : (s.outlet || '-'),

        // Paket
        itemType: s.itemType || '-',
        weight: s.weight || 0,
        dimensions: s.dimensions || null,
        volumetricWeight: s.volumetricWeight || 0,
        chargeableWeight: s.chargeableWeight || 0,
        service: s.service || '-',
        etd: s.etd || '-',
        insurance: s.insurance || false,
        itemValue: s.itemValue || 0,

        // Biaya
        shippingCost: s.shippingCost || 0,
        insuranceCost: s.insuranceCost || 0,
        totalCost: s.totalCost || 0,
        paymentMethod: s.paymentMethod || '-',
        paymentStatus: s.paymentStatus || '-',

        // Kurir
        courier: s.courier || '-',

        // Riwayat
        history: s.history || []
    }));
}

// Get Finance Data (Mock)
function getFinanceData() {
    return getShipmentsData().map((s, index) => ({
        id: `TRX-${(index + 1).toString().padStart(6, '0')}`,
        date: s.date || '2026-04-01',
        description: `Pengiriman ${s.resiNumber}`,
        amount: Math.floor(25000 + Math.random() * 500000),
        status: 'Success',
        type: index % 3 === 0 ? 'Cash' : 'Transfer'
    }));
}

// Rendering Logic
function initDataManager(currentTab = 'outlet') {
    renderTab(currentTab);
    
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.addEventListener('click', (e) => {
            const tab = e.target.getAttribute('data-tab');
            if (tab) {
                // If on a different page, redirected handled by HTML links
                // but this script is shared
            }
        });
    });
}

/**
 * OUTLET VIEW
 */
async function renderOutletView(container) {
    container.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 300px; color: var(--primary-blue);">
            <div class="loading-spinner" style="width: 40px; height: 40px; border: 4px solid rgba(26, 58, 82, 0.1); border-top-color: var(--primary-blue); border-radius: 50%; animation: spin 1s linear infinite;"></div>
            <p style="margin-top: 1rem; font-weight: 500;">Mengambil Data Wilayah Indonesia...</p>
        </div>
        <style>
            @keyframes spin { to { transform: rotate(360deg); } }
        </style>
    `;

    await fetchCities();
    const outlets = getOutletsData();
    const provinces = [...new Set(outlets.map(d => d.province))].sort();
    const totalKurir = outlets.length * CURRIERS_PER_OUTLET;

    container.innerHTML = `
        <div class="page-header-section">
            <p class="page-subtitle" style="color: #44759a; font-weight: 500;">Temukan outlet OneExpress diseluruh Indonesia</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total Outlet</div>
                <div class="value">${outlets.length}</div>
            </div>
            <div class="stat-card">
                <div class="label">Total Provinsi</div>
                <div class="value">${provinces.length}</div>
            </div>
            <div class="stat-card">
                <div class="label">Jumlah Kurir</div>
                <div class="value">${totalKurir}</div>
            </div>
        </div>

        <div class="data-filter-bar">
            <div class="filter-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="outletSearch" placeholder="Cari Outlet atau Kota.....">
            </div>
            <div class="filter-select">
                <select id="provinceFilter">
                    <option value="">Semua Provinsi</option>
                    ${provinces.map(p => `<option value="${p}">${p}</option>`).join('')}
                </select>
            </div>
        </div>

        <div class="outlet-grid" id="outletGrid"></div>
    `;

    const grid = document.getElementById('outletGrid');
    const searchInput = document.getElementById('outletSearch');
    const filterSelect = document.getElementById('provinceFilter');

    function update() {
        const query = searchInput.value.toLowerCase();
        const province = filterSelect.value;

        const filtered = outlets.filter(o => 
            (o.name.toLowerCase().includes(query) || o.city.toLowerCase().includes(query)) &&
            (!province || o.province === province)
        );

        grid.innerHTML = filtered.map(outlet => `
            <div class="outlet-card">
                <div class="outlet-card-header">${outlet.name}</div>
                <div class="outlet-card-body">
                    <div class="outlet-info-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        <span>${outlet.address}</span>
                    </div>
                    <div class="outlet-info-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        <span>${outlet.phone}</span>
                    </div>
                    <div class="outlet-info-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        <span>${outlet.owner}</span>
                    </div>
                </div>
                <div class="outlet-card-footer">
                    <span class="kurir-label">Jumlah Kurir</span>
                    <span class="kurir-count">${outlet.kurirCount}</span>
                </div>
            </div>
        `).join('');
    }

    searchInput.addEventListener('input', update);
    filterSelect.addEventListener('change', update);
    
    // Initial update
    update();
}

/**
 * KURIR DETAIL VIEW
 */
function renderKurirDetail(kurirId) {
    const kurirs = getKurirsData();
    const kurir = kurirs.find(k => k.id === kurirId);
    if (!kurir) return;

    const container = document.getElementById('mainContentArea');
    
    container.innerHTML = `
        <div class="page-header-section" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 1.5rem; margin-bottom: 2rem;">
            <div>
                <h1 class="page-title" style="margin-bottom: 0.25rem;">📂 Informasi Kurir</h1>
                <p class="page-subtitle">Detail data lengkap kurir OneExpress</p>
            </div>
            <button onclick="renderTab('kurir')" class="btn-back" style="background: #f1f5f9; border: none; padding: 0.6rem 1.25rem; border-radius: 8px; cursor: pointer; font-weight: 600; color: #475569; display: flex; align-items: center; gap: 0.5rem; transition: all 0.2s;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                Kembali ke Daftar
            </button>
        </div>

        <div class="detail-container" style="display: grid; grid-template-columns: 350px 1fr; gap: 2rem;">
            <!-- Left Column: Profile Card -->
            <div class="profile-sidebar">
                <div class="card" style="background: white; border-radius: 16px; box-shadow: 0 4px 12px rgba(26,58,82,0.05); padding: 2rem; border: 1px solid #f1f5f9; text-align: center;">
                    <div style="width: 120px; height: 120px; background: linear-gradient(135deg, var(--primary-blue), #2563eb); border-radius: 30px; margin: 0 auto 1.5rem; display: flex; align-items: center; justify-content: center; color: white; font-size: 3rem; font-weight: 700; box-shadow: 0 8px 16px rgba(37,99,235,0.2);">
                        ${kurir.name.charAt(0)}
                    </div>
                    <h2 style="font-size: 1.5rem; font-weight: 700; color: #1e293b; margin-bottom: 0.5rem;">${kurir.shortName}</h2>
                    <p style="color: #64748b; font-weight: 500; margin-bottom: 1.5rem;">${kurir.id}</p>
                    
                    <div style="background: ${kurir.status === 'Aktif' ? '#d1fae5' : '#fef3c7'}; color: ${kurir.status === 'Aktif' ? '#065f46' : '#92400e'}; padding: 0.5rem 1rem; border-radius: 20px; font-weight: 700; font-size: 0.9rem; display: inline-block;">
                        ${kurir.status}
                    </div>

                    <div style="margin-top: 2rem; text-align: left; border-top: 1px solid #f1f5f9; padding-top: 1.5rem;">
                        <h4 style="font-size: 0.85rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 1rem;">Ringkasan Kinerja</h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                            <div style="background: #f8fafc; padding: 1rem; border-radius: 12px;">
                                <div style="font-size: 0.75rem; color: #64748b;">Berhasil</div>
                                <div style="font-size: 1.1rem; font-weight: 700; color: #10b981;">${kurir.successCount}</div>
                            </div>
                            <div style="background: #f8fafc; padding: 1rem; border-radius: 12px;">
                                <div style="font-size: 0.75rem; color: #64748b;">Rating</div>
                                <div style="font-size: 1.1rem; font-weight: 700; color: #f59e0b;">${kurir.rating > 0 ? kurir.rating.toFixed(1) + ' ⭐' : 'N/A'}</div>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 2rem; border-top: 2px dashed #f1f5f9; padding-top: 1.5rem; text-align: center;">
                        <h4 style="font-size: 0.9rem; font-weight: 700; color: #1e293b; margin-bottom: 0.75rem;">⭐ Beri Rating Kinerja</h4>
                        <div style="display: flex; justify-content: center; gap: 0.5rem; margin-bottom: 1rem;">
                            ${[1, 2, 3, 4, 5].map(star => `
                                <button onclick="submitKurirRating('${kurir.id}', ${star})" style="background: none; border: none; cursor: pointer; font-size: 1.5rem; color: ${star <= Math.round(kurir.rating) ? '#f59e0b' : '#cbd5e1'}; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'">
                                    ★
                                </button>
                            `).join('')}
                        </div>
                        <p style="font-size: 0.75rem; color: #64748b;">Klik bintang untuk mengevaluasi kinerja kurir.</p>
                    </div>
                </div>
            </div>

            <!-- Right Column: Details Sections -->
            <div class="detail-sections" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
                
                <!-- 1. Identitas -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #eff6ff; color: #2563eb; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">1</span>
                        Identitas Kurir
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">ID Kurir</span><span style="font-weight: 600;">${kurir.id}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Nama Lengkap</span><span style="font-weight: 600;">${kurir.shortName}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Jenis Kelamin</span><span style="font-weight: 600;">${kurir.gender}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Tgl Lahir</span><span style="font-weight: 600;">${kurir.dob}</span></div>
                        <div style="flex-direction: column;"><span style="color: #64748b;">Alamat</span><p style="font-weight: 600; margin-top: 0.25rem;">${kurir.address}</p></div>
                    </div>
                </div>

                <!-- 2. Kontak -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #f0fdf4; color: #10b981; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">2</span>
                        Kontak Kurir
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Nomor Telepon</span><span style="font-weight: 600;">${kurir.phone}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Email</span><span style="font-weight: 600;">${kurir.email}</span></div>
                    </div>
                </div>

                <!-- 3. Data Akun -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #fef2f2; color: #ef4444; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">3</span>
                        Data Akun Sistem
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Username</span><span style="font-weight: 600;">${kurir.username}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Password</span><span style="font-weight: 600;">********</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Role</span><span style="font-weight: 600; color: #2563eb;">${kurir.role}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Status Akun</span><span style="font-weight: 600; color: #10b981;">${kurir.accountStatus}</span></div>
                    </div>
                </div>

                <!-- 4. Data Operasional -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #fff7ed; color: #f97316; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">4</span>
                        Data Operasional
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Wilayah Tugas</span><span style="font-weight: 600;">${kurir.area}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Kendaraan</span><span style="font-weight: 600;">${kurir.vehicleType}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Plat Nomor</span><span style="font-weight: 600;">${kurir.vehiclePlate}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Kapasitas Muatan</span><span style="font-weight: 600;">${kurir.capacity}</span></div>
                        <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                            ${kurir.services.map(s => `<span style="background: #f1f5f9; color: #475569; padding: 0.2rem 0.6rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600;">${s}</span>`).join('')}
                        </div>
                    </div>
                </div>

                <!-- 5. Status Kerja -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #eff6ff; color: #2563eb; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">5</span>
                        Status Kerja
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Status</span><span style="font-weight: 600; color: #2563eb;">${kurir.status}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Paket Dibawa</span><span style="font-weight: 600;">${kurir.currentPackages} Item</span></div>
                        <div style="flex-direction: column;"><span style="color: #64748b;">Lokasi GPS</span><p style="font-weight: 600; margin-top: 0.25rem;">${kurir.lastGPS}</p></div>
                    </div>
                </div>

                <!-- 6. Kinerja -->
                <div class="card" style="background: white; border-radius: 16px; padding: 1.5rem; border: 1px solid #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <h3 style="font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <span style="background: #f0fdf4; color: #10b981; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">6</span>
                        Data Kinerja
                    </h3>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Total Paket</span><span style="font-weight: 600;">${kurir.totalSent}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #10b981;">Berhasil</span><span style="font-weight: 600;">${kurir.successCount}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #ef4444;">Gagal</span><span style="font-weight: 600;">${kurir.failedCount}</span></div>
                        <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">Avg Waktu</span><span style="font-weight: 600;">${kurir.avgDeliveryTime}</span></div>
                    </div>
                </div>

            </div>
        </div>
    `;
}

/**
 * SUBMIT RATING FEATURE
 */
function submitKurirRating(kurirId, ratingValue) {
    const kurirs = getKurirsData();
    const index = kurirs.findIndex(k => k.id === kurirId);
    if (index !== -1) {
        kurirs[index].rating = ratingValue;
        // In reality, this might be saved to localStorage or a server
        console.log(`Rating ${ratingValue} submitted for Courier ${kurirId}`);
        
        // Show notification (uses showNotification from app.js)
        if (typeof showNotification === 'function') {
            showNotification(`Berhasil memberikan rating ${ratingValue} ⭐ untuk ${kurirs[index].shortName}`, 'success');
        } else {
            alert(`Berhasil memberikan rating ${ratingValue} ⭐ untuk ${kurirs[index].shortName}`);
        }
        
        // Refresh the detail view
        renderKurirDetail(kurirId);
    }
}
async function renderKurirView(container) {
    container.innerHTML = `<p>Memuat data kurir...</p>`;
    await fetchCities();
    const kurirs = getKurirsData();
    const outlets = getOutletsData();
    const provinces = [...new Set(outlets.map(d => d.province))].sort();
    const outletNames = [...new Set(kurirs.map(k => k.outlet))].sort();

    container.innerHTML = `
        <div class="page-header-section">
            <h1 class="page-title">Data Kurir</h1>
            <p class="page-subtitle">Temukan data kurir OneExpress diseluruh Indonesia</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total Outlet</div>
                <div class="value">${outlets.length}</div>
            </div>
            <div class="stat-card">
                <div class="label">Total Provinsi</div>
                <div class="value">${provinces.length}</div>
            </div>
            <div class="stat-card" style="border-bottom: 4px solid var(--accent-orange);">
                <div class="label">Jumlah Kurir</div>
                <div class="value">${kurirs.length}</div>
            </div>
        </div>

        <div class="data-filter-bar">
            <div class="filter-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="kurirSearch" placeholder="Cari Kurir atau Kota ....">
            </div>
            <div class="filter-select">
                <select id="outletFilter">
                    <option value="">Semua Outlet</option>
                    ${outletNames.map(o => `<option value="${o}">${o}</option>`).join('')}
                </select>
            </div>
            <div class="filter-select">
                <select id="statusFilter">
                    <option value="">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Non-Aktif">Non-Aktif</option>
                </select>
            </div>
        </div>

        <div class="data-table-section">
            <table class="data-table-custom">
                <thead>
                    <tr>
                        <th>ID KURIR</th>
                        <th>NAMA</th>
                        <th>NO. TELP</th>
                        <th>OUTLET</th>
                        <th>STATUS</th>
                        <th>PENGIRIMAN</th>
                    </tr>
                </thead>
                <tbody id="kurirTableBody"></tbody>
            </table>
        </div>
    `;

    const tbody = document.getElementById('kurirTableBody');
    const searchInput = document.getElementById('kurirSearch');
    const outletFilter = document.getElementById('outletFilter');
    const statusFilter = document.getElementById('statusFilter');

    function update() {
        const query = searchInput.value.toLowerCase();
        const outlet = outletFilter.value;
        const status = statusFilter.value;

        const filtered = kurirs.filter(k => 
            (k.name.toLowerCase().includes(query) || k.id.toLowerCase().includes(query) || k.outlet.toLowerCase().includes(query)) &&
            (!outlet || k.outlet === outlet) &&
            (!status || k.status === status)
        );

        tbody.innerHTML = filtered.slice(0, 100).map(k => `
            <tr onclick="renderKurirDetail('${k.id}')" style="cursor: pointer;">
                <td><strong>${k.id}</strong></td>
                <td style="font-weight: 500;">${k.name}</td>
                <td style="color: #6b7280;">${k.phone}</td>
                <td>${k.outlet}</td>
                <td><span class="status-badge" style="background: ${k.status === 'Aktif' ? '#d1fae5' : k.status === 'Offline' ? '#f3f4f6' : '#dbeafe'}; color: ${k.status === 'Aktif' ? '#065f46' : k.status === 'Offline' ? '#4b5563' : '#1e40af'}; padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.8rem; font-weight: 600;">${k.status}</span></td>
                <td style="font-weight: 700; text-align: center;">${k.deliveries}</td>
            </tr>
        `).join('');
    }

    searchInput.addEventListener('input', update);
    outletFilter.addEventListener('change', update);
    statusFilter.addEventListener('change', update);
    update();
}

/**
 * PENGIRIMAN VIEW
 */
async function renderPengirimanView(container) {
    await fetchCities();
    const shipments = getShipmentsData();

    const deliveredCount = shipments.filter(s => ['terkirim','delivered','sampai'].some(k => s.status.toLowerCase().includes(k))).length;
    const pendingCount = shipments.filter(s => s.status.toLowerCase().includes('pending')).length;
    const transitCount = shipments.filter(s => s.status.toLowerCase().includes('transit')).length;
    const cancelCount = shipments.filter(s => s.status.toLowerCase().includes('cancel')).length;


    // Status badge helper
    function statusBadge(status) {
        const s = (status || '').toLowerCase();
        let bg = '#f1f5f9', color = '#475569', label = status || '-';
        if (s.includes('terkirim') || s.includes('delivered') || s.includes('sampai')) { bg = '#d1fae5'; color = '#065f46'; label = 'Terkirim'; }
        else if (s.includes('transit') || s.includes('perjalanan')) { bg = '#dbeafe'; color = '#1e40af'; label = 'Transit'; }
        else if (s.includes('pending') || s.includes('belum')) { bg = '#fef9c3'; color = '#854d0e'; label = 'Pending'; }
        else if (s.includes('cancel')) { bg = '#fee2e2'; color = '#991b1b'; label = 'Dibatalkan'; }
        return `<span style="background:${bg};color:${color};padding:0.2rem 0.65rem;border-radius:20px;font-size:0.78rem;font-weight:700;white-space:nowrap;">${label}</span>`;
    }

    function paymentBadge(status) {
        const s = (status || '').toLowerCase();
        if (s.includes('lunas') || s.includes('paid')) return `<span style="background:#d1fae5;color:#065f46;padding:0.15rem 0.5rem;border-radius:12px;font-size:0.72rem;font-weight:700;">Lunas</span>`;
        return `<span style="background:#fee2e2;color:#991b1b;padding:0.15rem 0.5rem;border-radius:12px;font-size:0.72rem;font-weight:700;">Belum Bayar</span>`;
    }

    function serviceLabel(service) {
        const m = { ekonomi: '🐢 Ekonomi', reguler: '📦 Reguler', express: '⚡ Express', sameday: '🚀 Same Day' };
        return m[(service||'').toLowerCase()] || service || '-';
    }

    container.innerHTML = `
        <div class="page-header-section" style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
                <h1 class="page-title">Data Pengiriman</h1>
                <p class="page-subtitle">Rincian lengkap seluruh data pengiriman paket OneExpress</p>
            </div>
            <a href="form-pengiriman.html" style="background:var(--primary-blue);color:white;padding:0.65rem 1.25rem;border-radius:8px;font-weight:600;text-decoration:none;font-size:0.9rem;display:flex;align-items:center;gap:0.5rem;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Tambah Pengiriman
            </a>
        </div>

        <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);">
            <div class="stat-card">
                <div class="label">Total Pengiriman</div>
                <div class="value" style="color:var(--primary-blue);">${shipments.length}</div>
            </div>
            <div class="stat-card" style="border-bottom:4px solid #10b981;">
                <div class="label">Terkirim</div>
                <div class="value" style="color:#10b981;">${deliveredCount}</div>
            </div>
            <div class="stat-card" style="border-bottom:4px solid #3b82f6;">
                <div class="label">Dalam Transit</div>
                <div class="value" style="color:#3b82f6;">${transitCount}</div>
            </div>
            <div class="stat-card" style="border-bottom:4px solid #f59e0b;">
                <div class="label">Menunggu</div>
                <div class="value" style="color:#f59e0b;">${pendingCount}</div>
            </div>
        </div>

        <div class="data-filter-bar" style="flex-wrap:wrap;gap:0.75rem;">
            <div class="filter-search" style="flex:2;min-width:200px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="shipmentSearch" placeholder="Cari resi, pengirim, penerima, kota....">
            </div>
            <div class="filter-select">
                <select id="shipmentStatusFilter">
                    <option value="">Semua Status</option>
                    <option value="pending">Menunggu (Pending)</option>
                    <option value="transit">Transit</option>
                    <option value="terkirim">Terkirim</option>
                    <option value="cancel">Dibatalkan</option>
                </select>
            </div>
            <div class="filter-select">
                <select id="shipmentServiceFilter">
                    <option value="">Semua Layanan</option>
                    <option value="ekonomi">Ekonomi</option>
                    <option value="reguler">Reguler</option>
                    <option value="express">Express</option>
                    <option value="sameday">Same Day</option>
                </select>
            </div>
            <div class="filter-select">
                <select id="shipmentPaymentFilter">
                    <option value="">Semua Pembayaran</option>
                    <option value="lunas">Lunas</option>
                    <option value="belum">Belum Bayar</option>
                </select>
            </div>
        </div>

        <div class="data-table-section" style="overflow-x:auto;">
            <table class="data-table-custom" style="min-width:1100px;">
                <thead>
                    <tr>
                        <th>NO RESI</th>
                        <th>PENGIRIM</th>
                        <th>PENERIMA</th>
                        <th>RUTE</th>
                        <th>PAKET</th>
                        <th>LAYANAN</th>
                        <th>BIAYA</th>
                        <th>PEMBAYARAN</th>
                        <th>KURIR</th>
                        <th>STATUS</th>
                        <th>AKSI</th>
                    </tr>
                </thead>
                <tbody id="shipmentTableBody"></tbody>
            </table>
        </div>

        <!-- Detail Modal -->
        <div id="shipmentDetailModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:2000;overflow-y:auto;padding:2rem 1rem;">
            <div id="shipmentDetailContent" style="max-width:800px;margin:0 auto;background:white;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.3);"></div>
        </div>

        <style>
            #shipmentDetailModal { backdrop-filter: blur(4px); }
            .dm-info-row { display:flex; justify-content:space-between; align-items:flex-start; padding:0.55rem 0; border-bottom:1px solid #f1f5f9; gap:1rem; }
            .dm-info-row:last-child { border-bottom:none; }
            .dm-info-label { color:#64748b; font-size:0.82rem; flex-shrink:0; }
            .dm-info-value { font-weight:600; color:#1e293b; text-align:right; font-size:0.88rem; }
            .dm-section-title { font-size:0.78rem; color:#94a3b8; text-transform:uppercase; letter-spacing:0.06em; font-weight:700; margin:0 0 0.75rem; }
            .dm-card { background:white; border-radius:12px; padding:1.25rem; border:1px solid #f1f5f9; box-shadow:0 2px 8px rgba(0,0,0,0.03); }
        </style>
    `;

    const tbody = document.getElementById('shipmentTableBody');
    const searchInput = document.getElementById('shipmentSearch');
    const statusFilter = document.getElementById('shipmentStatusFilter');
    const serviceFilter = document.getElementById('shipmentServiceFilter');
    const paymentFilter = document.getElementById('shipmentPaymentFilter');

    function update() {
        const query = searchInput.value.toLowerCase();
        const status = statusFilter.value.toLowerCase();
        const service = serviceFilter.value.toLowerCase();
        const payment = paymentFilter.value.toLowerCase();

        const filtered = shipments.filter(s => {
            const matchQuery = !query || [
                s.resiNumber, s.senderName, s.receiverName, s.senderCity,
                s.receiverCity, s.outlet, s.courier, s.itemType
            ].some(v => (v||'').toLowerCase().includes(query));

            const matchStatus = !status || s.status.toLowerCase().includes(status);
            const matchService = !service || (s.service||'').toLowerCase().includes(service);
            const matchPayment = !payment || (s.paymentStatus||'').toLowerCase().includes(payment);

            return matchQuery && matchStatus && matchService && matchPayment;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:3rem;color:#94a3b8;">📭 Tidak ada data pengiriman ditemukan</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(s => `
            <tr style="cursor:pointer;" onclick="showShipmentDetail('${s.resiNumber}')">
                <td>
                    <div style="font-weight:700;color:var(--primary-blue);font-size:0.85rem;">${s.resiNumber}</div>
                    <div style="font-size:0.72rem;color:#94a3b8;">${s.createdDate ? new Date(s.createdDate).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}) : '-'}</div>
                </td>
                <td>
                    <div style="font-weight:600;">${s.senderName}</div>
                    <div style="font-size:0.75rem;color:#64748b;">${s.senderPhone}</div>
                </td>
                <td>
                    <div style="font-weight:600;">${s.receiverName}</div>
                    <div style="font-size:0.75rem;color:#64748b;">${s.receiverPhone}</div>
                </td>
                <td>
                    <div style="font-size:0.78rem;"><span style="color:#64748b;">Dari:</span> <strong>${s.senderCity}</strong></div>
                    <div style="font-size:0.78rem;margin-top:0.2rem;"><span style="color:#64748b;">Ke:</span> <strong>${s.receiverCity}</strong></div>
                    ${s.receiverDistrict && s.receiverDistrict !== '-' ? `<div style="font-size:0.7rem;color:#94a3b8;">${s.receiverDistrict}${s.receiverSubDistrict && s.receiverSubDistrict !== '-' ? ', '+s.receiverSubDistrict : ''}</div>` : ''}
                </td>
                <td>
                    <div style="font-size:0.78rem;">${s.itemType}</div>
                    <div style="font-size:0.72rem;color:#64748b;">${s.weight} kg${s.chargeableWeight && s.chargeableWeight !== s.weight ? ' (tagih: '+s.chargeableWeight+' kg)' : ''}</div>
                    ${s.dimensions ? `<div style="font-size:0.7rem;color:#94a3b8;">${s.dimensions.length}×${s.dimensions.width}×${s.dimensions.height} cm</div>` : ''}
                </td>
                <td style="font-size:0.82rem;">${serviceLabel(s.service)}</td>
                <td>
                    <div style="font-weight:700;color:#1e293b;font-size:0.85rem;">Rp ${(s.totalCost||0).toLocaleString('id-ID')}</div>
                    ${s.insurance ? `<div style="font-size:0.7rem;color:#64748b;">+Asuransi</div>` : ''}
                </td>
                <td>
                    <div>${paymentBadge(s.paymentStatus)}</div>
                    <div style="font-size:0.72rem;color:#64748b;margin-top:0.2rem;">${(s.paymentMethod||'-').charAt(0).toUpperCase()+(s.paymentMethod||'-').slice(1)}</div>
                </td>
                <td style="font-size:0.78rem;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${s.courier}">${s.courier !== '-' ? s.courier : '<span style="color:#94a3b8;">Belum ditugaskan</span>'}</td>
                <td>${statusBadge(s.status)}</td>
                <td onclick="event.stopPropagation()">
                    <a href="detail-pengiriman.html?resi=${s.resiNumber}" style="background:#eff6ff;color:#2563eb;border:none;padding:0.35rem 0.65rem;border-radius:6px;font-size:0.75rem;font-weight:600;text-decoration:none;display:inline-block;">Detail</a>
                </td>
            </tr>
        `).join('');
    }

    // Show detail modal
    window.showShipmentDetail = function(resiNumber) {
        const s = shipments.find(x => x.resiNumber === resiNumber);
        if (!s) return;
        const modal = document.getElementById('shipmentDetailModal');
        const content = document.getElementById('shipmentDetailContent');

        content.innerHTML = `
            <div style="background:linear-gradient(135deg,var(--primary-blue),#2563eb);padding:1.5rem 2rem;display:flex;justify-content:space-between;align-items:center;">
                <div>
                    <div style="color:rgba(255,255,255,0.7);font-size:0.78rem;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:0.25rem;">Detail Pengiriman</div>
                    <div style="color:white;font-size:1.35rem;font-weight:700;">${s.resiNumber}</div>
                    <div style="color:rgba(255,255,255,0.8);font-size:0.82rem;margin-top:0.2rem;">${s.createdDate ? new Date(s.createdDate).toLocaleString('id-ID',{day:'2-digit',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '-'}</div>
                </div>
                <div style="display:flex;gap:0.75rem;align-items:center;">
                    ${statusBadge(s.status)}
                    <button onclick="document.getElementById('shipmentDetailModal').style.display='none'" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);color:white;padding:0.5rem 1rem;border-radius:8px;cursor:pointer;font-weight:600;">✕ Tutup</button>
                </div>
            </div>
            <div style="padding:1.5rem 2rem;display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;">

                <!-- Pengirim -->
                <div class="dm-card">
                    <p class="dm-section-title">📤 Pengirim</p>
                    <div class="dm-info-row"><span class="dm-info-label">Nama</span><span class="dm-info-value">${s.senderName}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Telepon</span><span class="dm-info-value">${s.senderPhone}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Kota</span><span class="dm-info-value">${s.senderCity}</span></div>
                    ${s.senderDistrict !== '-' ? `<div class="dm-info-row"><span class="dm-info-label">Kecamatan</span><span class="dm-info-value">${s.senderDistrict}</span></div>` : ''}
                    ${s.senderSubDistrict !== '-' ? `<div class="dm-info-row"><span class="dm-info-label">Kelurahan</span><span class="dm-info-value">${s.senderSubDistrict}</span></div>` : ''}
                    <div class="dm-info-row"><span class="dm-info-label">Provinsi</span><span class="dm-info-value">${s.senderProvince}</span></div>
                    <div class="dm-info-row" style="flex-direction:column;gap:0.3rem;"><span class="dm-info-label">Alamat Lengkap</span><span style="font-size:0.82rem;color:#334155;line-height:1.5;">${s.senderAddress}</span></div>
                </div>

                <!-- Penerima -->
                <div class="dm-card">
                    <p class="dm-section-title">📥 Penerima</p>
                    <div class="dm-info-row"><span class="dm-info-label">Nama</span><span class="dm-info-value">${s.receiverName}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Telepon</span><span class="dm-info-value">${s.receiverPhone}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Kota</span><span class="dm-info-value">${s.receiverCity}</span></div>
                    ${s.receiverDistrict !== '-' ? `<div class="dm-info-row"><span class="dm-info-label">Kecamatan</span><span class="dm-info-value">${s.receiverDistrict}</span></div>` : ''}
                    ${s.receiverSubDistrict !== '-' ? `<div class="dm-info-row"><span class="dm-info-label">Kelurahan</span><span class="dm-info-value">${s.receiverSubDistrict}</span></div>` : ''}
                    <div class="dm-info-row"><span class="dm-info-label">Provinsi</span><span class="dm-info-value">${s.receiverProvince}</span></div>
                    <div class="dm-info-row" style="flex-direction:column;gap:0.3rem;"><span class="dm-info-label">Alamat Lengkap</span><span style="font-size:0.82rem;color:#334155;line-height:1.5;">${s.receiverAddress}</span></div>
                </div>

                <!-- Detail Paket -->
                <div class="dm-card">
                    <p class="dm-section-title">📦 Detail Paket</p>
                    <div class="dm-info-row"><span class="dm-info-label">Jenis Barang</span><span class="dm-info-value">${s.itemType}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Berat Aktual</span><span class="dm-info-value">${s.weight} kg</span></div>
                    ${s.volumetricWeight ? `<div class="dm-info-row"><span class="dm-info-label">Berat Volumetrik</span><span class="dm-info-value">${s.volumetricWeight} kg</span></div>` : ''}
                    ${s.chargeableWeight ? `<div class="dm-info-row"><span class="dm-info-label">Berat Ditagih</span><span class="dm-info-value" style="color:#2563eb;">${s.chargeableWeight} kg</span></div>` : ''}
                    ${s.dimensions ? `<div class="dm-info-row"><span class="dm-info-label">Dimensi (P×L×T)</span><span class="dm-info-value">${s.dimensions.length} × ${s.dimensions.width} × ${s.dimensions.height} cm</span></div>` : ''}
                    <div class="dm-info-row"><span class="dm-info-label">Layanan</span><span class="dm-info-value">${serviceLabel(s.service)}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Estimasi Tiba</span><span class="dm-info-value">${s.etd || '-'}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Asuransi</span><span class="dm-info-value">${s.insurance ? `✅ Ya (Nilai: Rp ${(s.itemValue||0).toLocaleString('id-ID')})` : '— Tidak'}</span></div>
                </div>

                <!-- Biaya & Pembayaran -->
                <div class="dm-card">
                    <p class="dm-section-title">💳 Biaya & Pembayaran</p>
                    <div class="dm-info-row"><span class="dm-info-label">Ongkos Kirim</span><span class="dm-info-value">Rp ${(s.shippingCost||0).toLocaleString('id-ID')}</span></div>
                    ${s.insurance ? `<div class="dm-info-row"><span class="dm-info-label">Biaya Asuransi</span><span class="dm-info-value">Rp ${(s.insuranceCost||0).toLocaleString('id-ID')}</span></div>` : ''}
                    <div class="dm-info-row" style="border-top:2px solid #f1f5f9;padding-top:0.75rem;margin-top:0.25rem;"><span class="dm-info-label" style="font-weight:700;color:#1e293b;">TOTAL</span><span class="dm-info-value" style="font-size:1rem;color:#10b981;">Rp ${(s.totalCost||0).toLocaleString('id-ID')}</span></div>
                    <div class="dm-info-row" style="margin-top:0.5rem;"><span class="dm-info-label">Metode</span><span class="dm-info-value" style="text-transform:capitalize;">${s.paymentMethod || '-'}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Status Bayar</span><span class="dm-info-value">${paymentBadge(s.paymentStatus)}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Outlet Asal</span><span class="dm-info-value">${s.outlet}</span></div>
                    <div class="dm-info-row"><span class="dm-info-label">Kurir</span><span class="dm-info-value">${s.courier !== '-' ? s.courier : '<span style="color:#94a3b8;">Belum Ditugaskan</span>'}</span></div>
                </div>

            </div>

            <!-- Riwayat Tracking -->
            ${s.history && s.history.length > 0 ? `
            <div style="padding:0 2rem 1.5rem;">
                <div class="dm-card">
                    <p class="dm-section-title">🗂️ Riwayat Pengiriman</p>
                    <div style="display:flex;flex-direction:column;gap:0;">
                    ${s.history.slice().reverse().map((h, i) => `
                        <div style="display:flex;gap:1rem;padding:0.75rem 0;border-bottom:${i < s.history.length-1 ? '1px dashed #f1f5f9' : 'none'};">
                            <div style="flex-shrink:0;width:8px;height:8px;border-radius:50%;background:${i===0 ? '#10b981' : '#cbd5e1'};margin-top:5px;"></div>
                            <div style="flex:1;">
                                <div style="font-weight:600;font-size:0.85rem;color:#1e293b;">${h.status || '-'}</div>
                                <div style="font-size:0.75rem;color:#64748b;margin-top:0.15rem;">${h.location || ''} · ${h.date || ''}</div>
                                ${h.recipient ? `<div style="font-size:0.75rem;color:#10b981;margin-top:0.1rem;">Diterima oleh: ${h.recipient}</div>` : ''}
                            </div>
                        </div>
                    `).join('')}
                    </div>
                </div>
            </div>` : ''}

            <div style="padding:1rem 2rem 1.5rem;display:flex;gap:0.75rem;justify-content:flex-end;">
                <a href="detail-pengiriman.html?resi=${s.resiNumber}" style="background:var(--primary-blue);color:white;padding:0.65rem 1.25rem;border-radius:8px;font-weight:600;text-decoration:none;font-size:0.88rem;">📋 Lihat Detail Lengkap</a>
                <button onclick="document.getElementById('shipmentDetailModal').style.display='none'" style="background:#f1f5f9;color:#475569;border:none;padding:0.65rem 1.25rem;border-radius:8px;font-weight:600;cursor:pointer;font-size:0.88rem;">Tutup</button>
            </div>
        `;

        modal.style.display = 'block';
        modal.onclick = function(e) { if (e.target === modal) modal.style.display = 'none'; };
    };

    searchInput.addEventListener('input', update);
    statusFilter.addEventListener('change', update);
    serviceFilter.addEventListener('change', update);
    paymentFilter.addEventListener('change', update);
    update();
}

/**
 * KEUANGAN VIEW
 */
async function renderKeuanganView(container) {
    await fetchCities();
    const transactions = getFinanceData();
    const totalRevenue = transactions.reduce((acc, curr) => acc + curr.amount, 0);

    container.innerHTML = `
        <div class="page-header-section">
            <h1 class="page-title">Data Keuangan</h1>
            <p class="page-subtitle">Pantau transaksi dan pendapatan OneExpress</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total Transaksi</div>
                <div class="value">${transactions.length}</div>
            </div>
            <div class="stat-card" style="border-bottom: 4px solid #10b981;">
                <div class="label">Total Pendapatan</div>
                <div class="value">Rp ${(totalRevenue/1000000).toFixed(1)}jt</div>
            </div>
            <div class="stat-card">
                <div class="label">Transaksi Sukses</div>
                <div class="value">${transactions.length}</div>
            </div>
        </div>

        <div class="data-filter-bar">
            <div class="filter-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="financeSearch" placeholder="Cari ID Transaksi atau deskripsi ....">
            </div>
            <div class="filter-select">
                <select id="paymentTypeFilter">
                    <option value="">Semua Metode</option>
                    <option value="Cash">Cash</option>
                    <option value="Transfer">Transfer</option>
                </select>
            </div>
        </div>

        <div class="data-table-section">
            <table class="data-table-custom">
                <thead>
                    <tr>
                        <th>ID TRX</th>
                        <th>TANGGAL</th>
                        <th>DESKRIPSI</th>
                        <th>METODE</th>
                        <th>JUMLAH</th>
                    </tr>
                </thead>
                <tbody id="financeTableBody"></tbody>
            </table>
        </div>
    `;

    const tbody = document.getElementById('financeTableBody');
    const searchInput = document.getElementById('financeSearch');
    const typeFilter = document.getElementById('paymentTypeFilter');

    function update() {
        const query = searchInput.value.toLowerCase();
        const type = typeFilter.value;

        const filtered = transactions.filter(t => 
            (t.id.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)) &&
            (!type || t.type === type)
        );

        tbody.innerHTML = filtered.map(t => `
            <tr>
                <td>${t.id}</td>
                <td>${t.date ? new Date(t.date).toLocaleDateString('id-ID') : '-'}</td>
                <td>${t.description}</td>
                <td>${t.type}</td>
                <td style="font-weight: 700; color: #10b981;">Rp ${t.amount.toLocaleString()}</td>
            </tr>
        `).join('');
    }

    searchInput.addEventListener('input', update);
    typeFilter.addEventListener('change', update);
    update();
}

/**
 * PESAN CUSTOMER VIEW
 */
async function renderPesanView(container) {
    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    const unreadCount = messages.filter(m => !m.read).length;

    container.innerHTML = `
        <div class="page-header-section">
            <h1 class="page-title">Pesan Customer</h1>
            <p class="page-subtitle">Daftar pesan masuk dari form kontak di Beranda</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total Pesan</div>
                <div class="value">${messages.length}</div>
            </div>
            <div class="stat-card" style="border-bottom: 4px solid #ef4444;">
                <div class="label">Belum Dibaca</div>
                <div class="value">${unreadCount}</div>
            </div>
            <div class="stat-card">
                <div class="label">Sudah Dibaca</div>
                <div class="value">${messages.length - unreadCount}</div>
            </div>
        </div>

        <div class="data-filter-bar">
            <div class="filter-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="pesanSearch" placeholder="Cari nama, email, atau subjek ....">
            </div>
            <div class="filter-select">
                <select id="pesanStatusFilter">
                    <option value="">Semua Status</option>
                    <option value="unread">Belum Dibaca</option>
                    <option value="read">Sudah Dibaca</option>
                </select>
            </div>
        </div>

        <div class="data-table-section">
            <table class="data-table-custom">
                <thead>
                    <tr>
                        <th>TANGGAL</th>
                        <th>NAMA</th>
                        <th>SUBJEK</th>
                        <th>STATUS</th>
                        <th>AKSI</th>
                    </tr>
                </thead>
                <tbody id="pesanTableBody"></tbody>
            </table>
        </div>
    `;

    const tbody = document.getElementById('pesanTableBody');
    const searchInput = document.getElementById('pesanSearch');
    const statusFilter = document.getElementById('pesanStatusFilter');

    function update() {
        const query = searchInput.value.toLowerCase();
        const status = statusFilter.value;

        const filtered = [...messages].reverse().filter(m => 
            (m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query) || m.subject.toLowerCase().includes(query)) &&
            (!status || (status === 'unread' ? !m.read : m.read))
        );

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 2rem; color: #94a3b8;">Tidak ada pesan ditemukan</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(m => `
            <tr>
                <td style="font-size: 0.8rem; color: #64748b;">${new Date(m.timestamp).toLocaleDateString('id-ID', {day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'})}</td>
                <td>
                    <div style="font-weight: 600;">${m.name}</div>
                    <div style="font-size: 0.75rem; color: #64748b;">${m.email}</div>
                </td>
                <td>
                    <div style="font-weight: 500;">${m.subject}</div>
                    <div style="font-size: 0.75rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px;">${m.message}</div>
                </td>
                <td>
                    <span class="status-badge" style="background: ${!m.read ? '#eff6ff' : '#f1f5f9'}; color: ${!m.read ? '#2563eb' : '#64748b'}; padding: 0.25rem 0.6rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">
                        ${!m.read ? 'Belum Dibaca' : 'Dibaca'}
                    </span>
                </td>
                <td>
                    <button onclick="deletePesan('${m.id}')" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 0.5rem; border-radius: 6px; transition: background 0.2s;">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                    ${!m.read ? `<button onclick="togglePesanRead('${m.id}')" style="background: none; border: none; color: #10b981; cursor: pointer; padding: 0.5rem; border-radius: 6px; transition: background 0.2s;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></button>` : ''}
                </td>
            </tr>
        `).join('');
    }

    searchInput.addEventListener('input', update);
    statusFilter.addEventListener('change', update);
    update();
}

// Global actions for Pesan
window.deletePesan = (id) => {
    if(!confirm('Hapus pesan ini?')) return;
    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    const filtered = messages.filter(m => m.id !== id);
    localStorage.setItem('oneexpress_messages', JSON.stringify(filtered));
    renderTab('pesan');
};

window.togglePesanRead = (id) => {
    const messages = JSON.parse(localStorage.getItem('oneexpress_messages') || '[]');
    const index = messages.findIndex(m => m.id === id);
    if(index !== -1) {
        messages[index].read = true;
        localStorage.setItem('oneexpress_messages', JSON.stringify(messages));
        renderTab('pesan');
    }
};

// Global Tab Rendering helper
async function renderTab(tab) {
    const container = document.getElementById('mainContentArea');
    if (!container) return;

    if (tab === 'outlet') {
        await renderOutletView(container);
    } else if (tab === 'kurir') {
        await renderKurirView(container);
    } else if (tab === 'pengiriman') {
        renderPengirimanView(container);
    } else if (tab === 'keuangan') {
        renderKeuanganView(container);
    } else if (tab === 'pesan') {
        await renderPesanView(container);
    } else {
        container.innerHTML = `<h3>Halaman ${tab} sedang dalam pengembangan</h3>`;
    }
}
