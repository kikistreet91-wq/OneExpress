// ===== SHIPPING COST CALCULATION =====

// Zone pricing (Rp per kg)
const ZONE_PRICES = {
    'zona1': 3000,  // Dalam Kota
    'zona2': 4000,  // Luar Kota (Satu Provinsi)
    'zona3': 5000,  // Antar Provinsi (Satu Pulau)
    'zona4': 7000   // Antar Pulau
};

/**
 * Calculate volumetric weight
 * Formula: (Length × Width × Height) / 6000
 */
function calculateVolumetricWeight(length, width, height) {
    return (length * width * height) / 6000;
}

/**
 * Calculate actual weight with rounding rules
 * - Weight < 1 kg → counted as 1 kg
 * - Weight ≤ 1.3 kg → counted as 1 kg  
 * - Weight > 1.3 kg → rounded up to next kg
 */
function calculateActualWeight(weight) {
    if (weight < 1) {
        return 1;
    }
    if (weight <= 1.3) {
        return 1;
    }
    return Math.ceil(weight);
}

/**
 * Determine chargeable weight (max of actual and volumetric)
 */
function calculateChargeableWeight(actualWeight, volumetricWeight) {
    const processedActual = calculateActualWeight(actualWeight);
    const roundedVolumetric = Math.ceil(volumetricWeight);
    return Math.max(processedActual, roundedVolumetric);
}

/**
 * Comprehensive city to province and island mapping
 */
const CITY_TO_PROVINCE = {
    // Jawa Barat
    'bandung': { province: 'Jawa Barat', island: 'Jawa' },
    'bekasi': { province: 'Jawa Barat', island: 'Jawa' },
    'bogor': { province: 'Jawa Barat', island: 'Jawa' },
    'depok': { province: 'Jawa Barat', island: 'Jawa' },
    'cimahi': { province: 'Jawa Barat', island: 'Jawa' },
    'sukabumi': { province: 'Jawa Barat', island: 'Jawa' },
    'cirebon': { province: 'Jawa Barat', island: 'Jawa' },
    'tasikmalaya': { province: 'Jawa Barat', island: 'Jawa' },

    // DKI Jakarta
    'jakarta': { province: 'DKI Jakarta', island: 'Jawa' },
    'jakarta pusat': { province: 'DKI Jakarta', island: 'Jawa' },
    'jakarta utara': { province: 'DKI Jakarta', island: 'Jawa' },
    'jakarta selatan': { province: 'DKI Jakarta', island: 'Jawa' },
    'jakarta barat': { province: 'DKI Jakarta', island: 'Jawa' },
    'jakarta timur': { province: 'DKI Jakarta', island: 'Jawa' },

    // Banten
    'tangerang': { province: 'Banten', island: 'Jawa' },
    'serang': { province: 'Banten', island: 'Jawa' },
    'cilegon': { province: 'Banten', island: 'Jawa' },

    // Jawa Tengah
    'semarang': { province: 'Jawa Tengah', island: 'Jawa' },
    'solo': { province: 'Jawa Tengah', island: 'Jawa' },
    'surakarta': { province: 'Jawa Tengah', island: 'Jawa' },
    'magelang': { province: 'Jawa Tengah', island: 'Jawa' },
    'pekalongan': { province: 'Jawa Tengah', island: 'Jawa' },
    'tegal': { province: 'Jawa Tengah', island: 'Jawa' },

    // DI Yogyakarta
    'yogyakarta': { province: 'DI Yogyakarta', island: 'Jawa' },
    'sleman': { province: 'DI Yogyakarta', island: 'Jawa' },
    'bantul': { province: 'DI Yogyakarta', island: 'Jawa' },

    // Jawa Timur
    'surabaya': { province: 'Jawa Timur', island: 'Jawa' },
    'malang': { province: 'Jawa Timur', island: 'Jawa' },
    'sidoarjo': { province: 'Jawa Timur', island: 'Jawa' },
    'gresik': { province: 'Jawa Timur', island: 'Jawa' },
    'mojokerto': { province: 'Jawa Timur', island: 'Jawa' },
    'kediri': { province: 'Jawa Timur', island: 'Jawa' },
    'blitar': { province: 'Jawa Timur', island: 'Jawa' },

    // Sumatera Utara
    'medan': { province: 'Sumatera Utara', island: 'Sumatera' },
    'deli serdang': { province: 'Sumatera Utara', island: 'Sumatera' },
    'binjai': { province: 'Sumatera Utara', island: 'Sumatera' },
    'pematangsiantar': { province: 'Sumatera Utara', island: 'Sumatera' },

    // Sumatera Barat
    'padang': { province: 'Sumatera Barat', island: 'Sumatera' },
    'bukittinggi': { province: 'Sumatera Barat', island: 'Sumatera' },
    'payakumbuh': { province: 'Sumatera Barat', island: 'Sumatera' },

    // Sumatera Selatan
    'palembang': { province: 'Sumatera Selatan', island: 'Sumatera' },
    'prabumulih': { province: 'Sumatera Selatan', island: 'Sumatera' },

    // Lampung
    'lampung': { province: 'Lampung', island: 'Sumatera' },
    'bandar lampung': { province: 'Lampung', island: 'Sumatera' },

    // Riau
    'pekanbaru': { province: 'Riau', island: 'Sumatera' },
    'dumai': { province: 'Riau', island: 'Sumatera' },

    // Sulawesi Selatan
    'makassar': { province: 'Sulawesi Selatan', island: 'Sulawesi' },
    'pare-pare': { province: 'Sulawesi Selatan', island: 'Sulawesi' },

    // Sulawesi Utara
    'manado': { province: 'Sulawesi Utara', island: 'Sulawesi' },
    'tomohon': { province: 'Sulawesi Utara', island: 'Sulawesi' },

    // Sulawesi Tengah
    'palu': { province: 'Sulawesi Tengah', island: 'Sulawesi' },

    // Kalimantan Timur
    'balikpapan': { province: 'Kalimantan Timur', island: 'Kalimantan' },
    'samarinda': { province: 'Kalimantan Timur', island: 'Kalimantan' },
    'bontang': { province: 'Kalimantan Timur', island: 'Kalimantan' },

    // Kalimantan Barat
    'pontianak': { province: 'Kalimantan Barat', island: 'Kalimantan' },
    'singkawang': { province: 'Kalimantan Barat', island: 'Kalimantan' },

    // Kalimantan Selatan
    'banjarmasin': { province: 'Kalimantan Selatan', island: 'Kalimantan' },
    'banjarbaru': { province: 'Kalimantan Selatan', island: 'Kalimantan' },

    // Bali
    'denpasar': { province: 'Bali', island: 'Bali' },
    'badung': { province: 'Bali', island: 'Bali' },
    'gianyar': { province: 'Bali', island: 'Bali' }
};

/**
 * Get city info from mapping
 */
function getCityInfo(cityName) {
    if (!cityName) return { province: 'Unknown', island: 'Unknown' };
    
    const normalized = cityName.toLowerCase().trim()
        .replace('kota ', '')
        .replace('kabupaten ', '')
        .replace('kab. ', '');

    // Direct match
    if (CITY_TO_PROVINCE[normalized]) {
        return CITY_TO_PROVINCE[normalized];
    }

    // Partial match
    for (let cityKey in CITY_TO_PROVINCE) {
        if (normalized.includes(cityKey) || cityKey.includes(normalized)) {
            return CITY_TO_PROVINCE[cityKey];
        }
    }

    // Try to guess island from province name if it's available in the string
    if (normalized.includes('jawa')) return { province: 'Unknown', island: 'Jawa' };
    if (normalized.includes('sumatera')) return { province: 'Unknown', island: 'Sumatera' };
    if (normalized.includes('kalimantan')) return { province: 'Unknown', island: 'Kalimantan' };
    if (normalized.includes('sulawesi')) return { province: 'Unknown', island: 'Sulawesi' };
    if (normalized.includes('papua')) return { province: 'Unknown', island: 'Papua' };
    if (normalized.includes('bali')) return { province: 'Unknown', island: 'Bali' };

    // Default to unknown
    return { province: 'Unknown', island: 'Unknown' };
}

/**
 * Determine zone based on origin and destination
 * Zona 1 – Dalam Kota (Same city/metropolitan area)
 * Zona 2 – Luar Kota (Same province, different city)
 * Zona 3 – Antar Provinsi (Same island, different province)
 * Zona 4 – Antar Pulau (Different islands)
 */
function determineZone(origin, destination) {
    const getInfo = (loc) => {
        if (typeof loc === 'object' && loc !== null) {
            // If it's an object from the form dropdowns
            const cityName = (loc.city || '').toLowerCase().trim();
            const provinceName = (loc.province || 'Unknown');
            
            // Determine island from province name if island is not provided
            let island = loc.island || 'Unknown';
            if (island === 'Unknown') {
                const provL = provinceName.toLowerCase();
                if (provL.includes('jawa') || provL.includes('jakarta') || provL.includes('banten') || provL.includes('yogyakarta')) island = 'Jawa';
                else if (provL.includes('sumatera') || provL.includes('aceh') || provL.includes('riau') || provL.includes('jambi') || provL.includes('lampung') || provL.includes('bangka')) island = 'Sumatera';
                else if (provL.includes('kalimantan')) island = 'Kalimantan';
                else if (provL.includes('sulawesi') || provL.includes('gorontalo')) island = 'Sulawesi';
                else if (provL.includes('papua')) island = 'Papua';
                else if (provL.includes('bali')) island = 'Bali';
                else if (provL.includes('nusa tenggara')) island = 'Nusa Tenggara';
                else if (provL.includes('maluku')) island = 'Maluku';
            }
            
            return {
                city: cityName,
                province: provinceName,
                island: island
            };
        }
        
        // If it's just a string (old behavior or simple input)
        const cityStr = (loc || '').toLowerCase().trim();
        const info = getCityInfo(cityStr);
        return { city: cityStr, ...info };
    };

    const originInfo = getInfo(origin);
    const destInfo = getInfo(destination);

    // Same city = Zona 1
    // Compare stripped names for better matching
    const stripCity = (name) => name.replace('kota ', '').replace('kabupaten ', '').replace('kab. ', '').trim();
    if (stripCity(originInfo.city) === stripCity(destInfo.city) && originInfo.city !== '') {
        return { id: 'zona1', name: 'Dalam Kota' };
    }

    // Check metropolitan areas (Jakarta, Bekasi, Tangerang, Depok, Bogor)
    const jakartaMetro = ['jakarta', 'bekasi', 'tangerang', 'depok', 'bogor'];
    const isOriginJakartaMetro = jakartaMetro.some(city => originInfo.city.includes(city));
    const isDestJakartaMetro = jakartaMetro.some(city => destInfo.city.includes(city));

    if (isOriginJakartaMetro && isDestJakartaMetro) {
        return { id: 'zona1', name: 'Dalam Kota' };
    }

    // Same province = Zona 2
    if (originInfo.province !== 'Unknown' && originInfo.province === destInfo.province) {
        return { id: 'zona2', name: 'Luar Kota (Satu Provinsi)' };
    }

    // Same island = Zona 3
    if (originInfo.island !== 'Unknown' && originInfo.island === destInfo.island) {
        return { id: 'zona3', name: 'Antar Provinsi (Satu Pulau)' };
    }

    // Different islands = Zona 4
    return { id: 'zona4', name: 'Antar Pulau' };
}

/**
 * Calculate shipping cost
 * Returns detailed breakdown including actual weight, volumetric weight, chargeable weight, zone, and total cost
 */
function calculateShippingCost(origin, destination, weight, length, width, height) {
    // Calculate weights
    const volumetricWeight = calculateVolumetricWeight(length, width, height);
    const actualWeightRounded = calculateActualWeight(weight);
    const chargeableWeight = calculateChargeableWeight(weight, volumetricWeight);

    // Determine zone
    const zone = determineZone(origin, destination);
    const pricePerKg = ZONE_PRICES[zone.id];

    // Calculate total cost
    const totalCost = chargeableWeight * pricePerKg;

    return {
        actualWeight: weight,
        actualWeightRounded: actualWeightRounded,
        volumetricWeight: parseFloat(volumetricWeight.toFixed(2)),
        chargeableWeight: chargeableWeight,
        zoneName: zone.name,
        zoneId: zone.id,
        pricePerKg: pricePerKg,
        shippingCost: totalCost,
        totalCost: totalCost
    };
}

/**
 * Calculate insurance cost (1% of item value)
 */
function calculateInsurance(itemValue) {
    return Math.ceil(itemValue * 0.01);
}

/**
 * Get zone display name
 */
function getZoneName(zone) {
    const names = {
        'zona1': 'Dalam Kota',
        'zona2': 'Luar Kota (Satu Provinsi)',
        'zona3': 'Antar Provinsi (Satu Pulau)',
        'zona4': 'Antar Pulau'
    };
    return names[zone] || zone;
}

/**
 * Get service type multiplier
 */
function getServiceMultiplier(serviceType) {
    const multipliers = {
        'ekonomi': 0.8,
        'reguler': 1,
        'express': 1.5,
        'sameday': 2
    };
    return multipliers[serviceType] || 1;
}

/**
 * Calculate total with service type
 */
function calculateTotalWithService(baseCost, serviceType, insuranceValue = 0) {
    const serviceMultiplier = getServiceMultiplier(serviceType);
    const shippingCost = Math.ceil(baseCost * serviceMultiplier);
    const insuranceCost = insuranceValue > 0 ? calculateInsurance(insuranceValue) : 0;

    return {
        shippingCost: shippingCost,
        insuranceCost: insuranceCost,
        total: shippingCost + insuranceCost
    };
}

// ===== MOCK TRACKING DATA =====
function getTrackingData(resiNumber) {
    // In production, this would fetch from backend
    const mockData = {
        'OEX1234567890': {
            resiNumber: 'OEX1234567890',
            status: 'terkirim',
            sender: 'John Doe',
            receiver: 'Jane Smith',
            origin: 'Jakarta',
            destination: 'Bandung',
            weight: 2,
            service: 'Reguler',
            cost: 10000,
            history: [
                { date: '2026-02-08 09:00', status: 'Paket diterima di outlet Jakarta', location: 'Jakarta' },
                { date: '2026-02-08 14:30', status: 'Paket dalam perjalanan', location: 'Jakarta' },
                { date: '2026-02-09 08:15', status: 'Paket tiba di kota tujuan', location: 'Bandung' },
                { date: '2026-02-09 15:45', status: 'Paket sedang diantar kurir', location: 'Bandung' },
                { date: '2026-02-09 17:20', status: 'Paket telah diterima', location: 'Bandung', recipient: 'Jane Smith' }
            ]
        }
    };

    return mockData[resiNumber] || null;
}

// ===== OUTLET DATA =====
function getOutlets(city = '') {
    const outlets = [
        {
            id: 1,
            name: 'OneExpress Jakarta Pusat',
            address: 'Jl. Sudirman No. 123, Jakarta Pusat',
            city: 'Jakarta',
            phone: '021-12345678',
            hours: 'Senin-Jumat: 08.00-17.00, Sabtu: 08.00-13.00',
            lat: -6.2088,
            lng: 106.8456
        },
        {
            id: 2,
            name: 'OneExpress Bandung',
            address: 'Jl. Asia Afrika No. 45, Bandung',
            city: 'Bandung',
            phone: '022-87654321',
            hours: 'Senin-Jumat: 08.00-17.00, Sabtu: 08.00-13.00',
            lat: -6.9175,
            lng: 107.6191
        },
        {
            id: 3,
            name: 'OneExpress Surabaya',
            address: 'Jl. Tunjungan No. 67, Surabaya',
            city: 'Surabaya',
            phone: '031-11223344',
            hours: 'Senin-Jumat: 08.00-17.00, Sabtu: 08.00-13.00',
            lat: -7.2575,
            lng: 112.7521
        }
    ];

    if (city) {
        return outlets.filter(outlet =>
            outlet.city.toLowerCase().includes(city.toLowerCase()) ||
            outlet.address.toLowerCase().includes(city.toLowerCase())
        );
    }

    return outlets;
}
