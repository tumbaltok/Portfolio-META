export type StageId = 'hulu' | 'pengolahan' | 'transmisi' | 'hilir';

export type RegionKey =
  | 'sidoarjo'
  | 'surabaya'
  | 'gresik'
  | 'kab_pasuruan'
  | 'pier_ptab'
  | 'kota_pasuruan';

export interface OperationalStage {
  readonly id: StageId;
  readonly order: number;
  readonly shortLabel: string;
  readonly title: string;
  readonly kmRange: string;
  readonly elevationLabel: string;
  readonly summary: string;
  readonly accentHex: string;
  readonly cameraPosition: readonly [number, number, number];
  readonly cameraTarget: readonly [number, number, number];
}

export interface MechanicalSubpart {
  readonly name: string;
  readonly role: string;
  readonly spec: string;
}

export interface InspectionNode {
  readonly id: string;
  readonly order: number;
  readonly code: string;
  readonly stageId: StageId;
  readonly title: string;
  readonly subtitle: string;
  readonly kmLabel: string;
  readonly elevationLabel: string;
  readonly worldPosition: readonly [number, number, number];
  readonly cameraPosition: readonly [number, number, number];
  readonly cameraTarget: readonly [number, number, number];
  readonly fluidProcessDescription: string;
  readonly mechanicalParts: readonly MechanicalSubpart[];
  readonly technicalSpecs: Readonly<Record<string, string>>;
  readonly referenceImage?: string;
  readonly referenceCaption?: string;
}

export interface OfftakeStationSpec {
  readonly index: number;
  readonly code: string;
  readonly name: string;
  readonly km: number;
  readonly trunkDiameterMm: number;
  readonly branchDiameterMm: number;
  readonly region: RegionKey;
  readonly offtakerName: string;
  readonly designFlowLps: number;
  readonly nominalInletBar: number;
  readonly regulatedOutletBar: number;
  readonly elevationMdpl: number;
}

export interface RegionalAllocationSpec {
  readonly key: RegionKey;
  readonly label: string;
  readonly offtakerEntity: string;
  readonly allocationLps: number;
  readonly sharePercent: number;
  readonly estimatedConnectionsSr: number;
  readonly colorHex: string;
  readonly rmCodes: readonly string[];
}

export const COMPANY_PROFILE = {
  legalName: 'PT Meta Adhya Tirta Umbulan',
  shortName: 'META Umbulan',
  role: 'Badan Usaha Pelaksana (BUP) Proyek Strategis Nasional KPBU SPAM Regional Umbulan',
  incorporationDeed: 'Akta Pendirian No. 87 tanggal 27 April 2016',
  headOffice: 'Jl. Gayungsari Barat III No. 47–49, Surabaya, Jawa Timur',
  plantLocation: 'Desa Umbulan, Kec. Winongan, Kab. Pasuruan, Jawa Timur',
  inauguration: '22 Maret 2021 oleh Presiden Republik Indonesia Joko Widodo',
  concessionScheme: 'KPBU Build-Operate-Transfer (BOT) — Masa Konsesi 25 Tahun',
  shareholders: [
    {
      entity: 'PT Medco Gas Indonesia (Grup PT Medco Energi Internasional Tbk)',
      ownershipPercent: 70,
      role: 'Pemegang saham pengendali, keahlian rekayasa utilitas, energi & perpipaan transmisi',
    },
    {
      entity: 'PT Bangun Cipta Kontraktor (Bangun Cipta Group)',
      ownershipPercent: 30,
      role: 'Mitra konsorsium konstruksi sipil, instalasi pengolahan air & jaringan hidraulik',
    },
  ],
  financialAndGovernance: {
    pjpk: 'Pemerintah Provinsi Jawa Timur',
    bulkOfftaker: 'PT Air Bersih Jatim (Perseroda) / eks-PDAB Provinsi Jawa Timur',
    totalInvestment: '±Rp 2,05 Triliun',
    viabilityGapFund: 'Rp 818 Miliar (Dukungan Kelayakan / VGF Kementerian Keuangan RI)',
    guaranteeProvider: 'PT Penjaminan Infrastruktur Indonesia (Persero) / PT PII',
    lenders: 'Sindikasi PT SMI (Persero) & PT Indonesia Infrastructure Finance (IIF)',
    revenueModel: 'Tarif Air Minum Curah (AMC) skema Take-or-Pay terukur Custody Transfer Flowmeter',
    qualityStandard:
      'Permenkes RI No. 2 Tahun 2023 (Pemantauan Online Analyzer 24/7 & Uji Terakreditasi PT SUCOFINDO)',
  },
  designCapacityLps: 4000,
  naturalSpringYieldLps: '4.000 – 5.000 L/detik (Akuifer Vulkanik Bromo–Tengger–Semeru)',
  transmissionLengthKm: 97.0,
  beneficiariesPeople: 1_300_000,
  targetHouseConnectionsSr: 310_000,
} as const;

export const OPERATIONAL_STAGES: readonly OperationalStage[] = [
  {
    id: 'hulu',
    order: 1,
    shortLabel: '01 • Hulu (Intake)',
    title: 'Sumber Mata Air Artesis & Bangunan Penyadap',
    kmRange: 'KM 0.00',
    elevationLabel: '+33,0 mdpl',
    summary:
      'Penyadapan air baku mata air artesis vulkanik Umbulan melalui kolam penurapan (broncapturing), saringan kisi SS304, pintu air penstock bermotor, dan sumur isap (wet well) anti-pusaran.',
    accentHex: '#10b981',
    cameraPosition: [-33.0, 10.5, 16.5],
    cameraTarget: [-31.5, 2.8, 0.0],
  },
  {
    id: 'pengolahan',
    order: 2,
    shortLabel: '02 • Pengolahan & Pompa',
    title: 'Disinfeksi Klorinasi, Pompa Utama KSB & Surge Vessel',
    kmRange: 'KM 0.05 – 0.40',
    elevationLabel: '+31,5 mdpl',
    summary:
      'Injeksi klorinasi terkendali dengan static in-line mixer, kontak clearwell, pemompaan utama 9×500 L/s KSB RDLO (450 kW, MCC 1.000 A, VFD Schneider), dan proteksi water hammer Surge Vessel.',
    accentHex: '#0ea5e9',
    cameraPosition: [-12.5, 11.5, 18.0],
    cameraTarget: [-12.5, 2.4, -0.8],
  },
  {
    id: 'transmisi',
    order: 3,
    shortLabel: '03 • Transmisi & Kontrol',
    title: 'Koridor Pipa Baja 97 KM, Katup, TBM & Booster Station',
    kmRange: 'KM 0.40 – 88.0',
    elevationLabel: '+30,0 s.d. +4,5 mdpl',
    summary:
      'Transmisi bertekanan Ø1.800–1.100 mm berlapis anti-korosi & proteksi katodik ICCP, dilengkapi air release valve, washout valve, terowongan TBM bawah tol, telemetri FO SCADA, dan stasiun booster.',
    accentHex: '#38bdf8',
    cameraPosition: [10.0, 11.5, 19.5],
    cameraTarget: [10.2, 1.5, 0.0],
  },
  {
    id: 'hilir',
    order: 4,
    shortLabel: '04 • Hilir (Distribusi)',
    title: '18 Rumah Meter Custody Transfer, Reservoir GFS & JDU PDAM',
    kmRange: 'KM 2.50 – 97.0',
    elevationLabel: '+4,5 s.d. +24,0 mdpl (Giri)',
    summary:
      'Serah terima air minum curah presisi tinggi melalui electromagnetic flowmeter & PRV/FCV di 18 Rumah Meter menuju balancing reservoir Permastore GFS dan jaringan distribusi 5 Kab/Kota + PIER.',
    accentHex: '#6366f1',
    cameraPosition: [34.0, 11.5, 18.5],
    cameraTarget: [34.0, 2.0, -0.4],
  },
];

export const INSPECTION_NODES: readonly InspectionNode[] = [
  {
    id: 'spring-basin',
    order: 1,
    code: 'HL-01',
    stageId: 'hulu',
    title: 'Kolam Penurapan Mata Air (Broncapturing Pond)',
    subtitle: 'Akuifer Artesis Vulkanik Umbulan • Debit Alami 4.000–5.000 L/s',
    kmLabel: 'KM 0.00',
    elevationLabel: '+33,0 mdpl',
    worldPosition: [-38.0, 2.9, 0.0],
    cameraPosition: [-43.2, 6.8, 8.2],
    cameraTarget: [-38.0, 2.6, 0.0],
    fluidProcessDescription:
      'Air tanah dalam dari daerah tangkapan vulkanik Bromo–Tengger muncul secara artesis dengan kekeruhan alami <0,5 NTU. Struktur penurapan beton menjaga tekanan hidrostatis alami, sementara mercu pelimpah (overflow weir) menyalurkan sisa debit >4.000 L/s ke sungai lokal untuk menjaga keseimbangan ekosistem hilir Winongan.',
    mechanicalParts: [
      {
        name: 'Dinding Penurapan Beton Bertulang K-350',
        role: 'Mengisolasi mata air dari limpasan permukaan dan kontaminasi eksternal',
        spec: 'Watertight RC Basin + Epoxy Sealant',
      },
      {
        name: 'Mercu Pelimpah (Sharp-Crested Overflow Weir)',
        role: 'Menstabilkan muka air hulu dan melepas kelebihan debit alami ke saluran ekologis',
        spec: 'Bibir Pelimpah Beton & Baja SS304',
      },
      {
        name: 'Pagar Pengaman Tubular & Jembatan Inspeksi',
        role: 'Proteksi keselamatan operator saat inspeksi visual kejernihan mata air',
        spec: 'Pipa Baja Galvanis Ø50 mm Cat Kuning Safety',
      },
    ],
    technicalSpecs: {
      'Debit Mata Air Alami': '4.000 – 5.000 L/detik',
      'Kapasitas Sadap KPBU': '4.000 L/detik (Kontinu 24/7)',
      'Kekeruhan Baku (Turbidity)': '0,35 – 0,48 NTU (Ultra-Jernih)',
      'Total Dissolved Solids': '165 – 182 ppm',
      'Elevasi Muka Air': '+33,0 meter di atas permukaan laut',
    },
    referenceImage: 'images/umbulan.jpg',
    referenceCaption: 'Kolam penurapan mata air Umbulan dengan pagar pengaman kuning & bangunan sadap.',
  },
  {
    id: 'trash-rack',
    order: 2,
    code: 'HL-02',
    stageId: 'hulu',
    title: 'Coarse & Fine Bar Screen (Trash Rack SS304)',
    subtitle: 'Penyaringan Mekanis Dua Tahap Penahan Material Organik',
    kmLabel: 'KM 0.02',
    elevationLabel: '+32,8 mdpl',
    worldPosition: [-32.2, 3.0, 0.0],
    cameraPosition: [-34.0, 5.1, 5.0],
    cameraTarget: [-32.2, 2.7, 0.0],
    fluidProcessDescription:
      'Aliran laminar dari kolam penurapan melewati kisi-kisi baja tahan karat miring 75° dengan kehilangan tinggi tekan (headloss) sangat kecil (<0,05 m). Kisi ini mencegah daun, ranting, atau kerikil vulkanik masuk ke ruang pompa sentrifugal.',
    mechanicalParts: [
      {
        name: 'Kisi Kasar & Halus (Parallel Flat Bars)',
        role: 'Menyaring partikel padat melayang berukuran >10 mm',
        spec: 'Stainless Steel AISI 304 • Jarak Kisi 25 mm & 10 mm',
      },
      {
        name: 'Frame Kanal Dudukan & Tie-Rod Pengaku',
        role: 'Menahan beban hidrodinamik aliran 4.000 L/s tanpa getaran resonansi',
        spec: 'UNP SS304 Anchored Frame + Spacer Sleeve',
      },
      {
        name: 'Differential Level Sensor (Ultrasonic)',
        role: 'Mendeteksi selisih muka air sebelum/sesudah saringan sebagai indikator pembersihan',
        spec: '4–20 mA IP68 Ultrasonic Transducer',
      },
    ],
    technicalSpecs: {
      Material: 'Stainless Steel AISI 304 (Food & Water Grade)',
      'Sudut Kemiringan': '75° terhadap bidang horizontal',
      'Kecepatan Alir Melalui Kisi': '0,45 – 0,65 m/detik',
      'Headloss Desain Maksimum': '< 50 mm kolom air',
    },
  },
  {
    id: 'sluice-gate',
    order: 3,
    code: 'HL-03',
    stageId: 'hulu',
    title: 'Motorized Rising-Stem Penstock (Sluice Gate)',
    subtitle: 'Pintu Air Sadap Utama Berpenggerak Aktuator Elektrik',
    kmLabel: 'KM 0.03',
    elevationLabel: '+32,6 mdpl',
    worldPosition: [-29.2, 3.5, 0.0],
    cameraPosition: [-30.8, 5.8, 4.8],
    cameraTarget: [-29.2, 3.2, 0.0],
    fluidProcessDescription:
      'Mengatur bukaan penampang saluran sadap utama menuju sumur isap (wet well) serta berfungsi sebagai isolasi total saat pemeliharaan saluran hulu. Ulir pengangkat (rising stem) bergerak presisi dikendalikan lokal maupun dari SCADA.',
    mechanicalParts: [
      {
        name: 'Daun Pintu & Frame Pengarah (Gate Leaf & Guide)',
        role: 'Menutup rapat bukaan saluran beton dengan segel perunggu/EPDM empat sisi',
        spec: 'Ductile Iron / SS304 Leaf + Bronze Seating Faces',
      },
      {
        name: 'Threaded Rising Stem & Bevel Gearbox',
        role: 'Mengubah putaran torsi tinggi motor menjadi gerak translasi vertikal daun pintu',
        spec: 'Trapezoidal ACME Screw SS316 + Stem Cover Tube',
      },
      {
        name: 'Multi-Turn Electric Actuator + Handwheel',
        role: 'Penggerak otomatis terintegrasi limit switch, torque switch & roda tangan darurat',
        spec: '380V 3-Phase IP68 Actuator + Manual Declutch',
      },
    ],
    technicalSpecs: {
      'Tipe Pintu Air': 'Wall-Mounted Rising-Stem Penstock',
      'Dimensi Bukaan': '2.200 × 2.000 mm',
      'Kebocoran Maksimum': 'Sesuai AWWA C561 (< 1,2 L/menit/m seal)',
      'Mode Operasi': 'Remote SCADA / Local Pushbutton / Manual Handwheel',
    },
  },
  {
    id: 'wet-well',
    order: 4,
    code: 'HL-04',
    stageId: 'hulu',
    title: 'Intake Wet Well, Anti-Vortex & Bellmouth Suction',
    subtitle: 'Sumur Pengumpul Peredam Turbulensi & Mulut Isap Anti-Kavitasi',
    kmLabel: 'KM 0.05',
    elevationLabel: '+32,0 mdpl',
    worldPosition: [-25.6, 2.5, 0.0],
    cameraPosition: [-26.2, 5.4, 5.8],
    cameraTarget: [-25.6, 2.1, 0.0],
    fluidProcessDescription:
      'Menstabilkan profil kecepatan air sebelum memasuki pipa isap utama. Pelat sekat silang (vortex breaker) menghentikan pusaran udara permukaan, sedangkan mulut pipa berbentuk terompet (bellmouth) mempercepat fluida secara mulus guna menjaga NPSHa jauh di atas NPSHr pompa.',
    mechanicalParts: [
      {
        name: 'Flared Suction Bellmouth Inlet',
        role: 'Meminimalkan koefisien kehilangan masuk (K ≈ 0,04) dan mencegah separasi aliran',
        spec: 'Carbon Steel Epoxy-Coated Ø2.200 → Ø1.800 mm',
      },
      {
        name: 'Cruciform Anti-Vortex Baffle Plate',
        role: 'Memecah momentum rotasi fluida agar udara tidak terisap ke impeller pompa',
        spec: 'Pelat Baja SS304 Silang 4-Sirip di Bawah Bellmouth',
      },
      {
        name: 'Puddle Flange Wall Penetration',
        role: 'Sambungan kedap air menembus dinding beton bertulang sumur isap',
        spec: 'Welded Steel Puddle Collar Collar Embedded in RC Wall',
      },
    ],
    technicalSpecs: {
      'Standar Hidraulik Sump': 'Hydraulic Institute ANSI/HI 9.8',
      'Submergence Minimum': '2,8 meter di atas bibir bellmouth',
      'Sensor Level Air': 'Dual Redundant Radar / Ultrasonic Level Transmitter',
      'Kondisi NPSHa': '> 11,5 meter (Bebas Kavitasi)',
    },
  },
  {
    id: 'chlorination-mixer',
    order: 5,
    code: 'PG-01',
    stageId: 'pengolahan',
    title: 'Skid Disinfeksi Klorinasi & In-Line Static Mixer',
    subtitle: 'Injeksi Disinfektan Terukur, Pengaduk Heliks Statis & Online Analyzer',
    kmLabel: 'KM 0.12',
    elevationLabel: '+31,5 mdpl',
    worldPosition: [-20.0, 2.1, 0.0],
    cameraPosition: [-21.0, 5.0, 6.2],
    cameraTarget: [-20.0, 1.9, -0.4],
    fluidProcessDescription:
      'Karena air baku mata air Umbulan telah jernih alami, pengolahan difokuskan pada disinfeksi presisi. Larutan klorin diinjeksikan melalui injection quill di pusat aliran lalu diaduk seketika oleh sirip heliks Static Mixer tanpa motor tambahan, dilanjutkan waktu kontak di Clearwell agar sisa klor bebas terjaga hingga ujung pipa 97 km.',
    mechanicalParts: [
      {
        name: 'Chemical Dosing Skid & Diaphragm Metering Pumps',
        role: 'Menginjeksikan dosis klorin proporsional terhadap sinyal flowmeter (flow-paced dosing)',
        spec: 'Duty/Standby Digital Dosing Pump + Tangki HDPE Bunded',
      },
      {
        name: 'Injection Quill, Check Valve & Helical Static Mixer',
        role: 'Mencampur reagen secara homogen (CoV < 0,05) dalam panjang 3× diameter pipa',
        spec: 'Elemen Heliks SS316L 4-Segmen di Dalam Spool Flensa DN 1800',
      },
      {
        name: 'Online Water Quality Analyzer & Uji SUCOFINDO',
        role: 'Memantau pH, Turbidity, TDS, dan Free Residual Chlorine secara kontinu 24/7',
        spec: 'Amperometric Cl2 Sensor + Nephelometric NTU + Verifikasi Lab',
      },
    ],
    technicalSpecs: {
      'Target Dosis Klorin Hulu': '0,60 – 1,00 mg/L (Menyesuaikan Waktu Tempuh)',
      'Target Sisa Klor Bebas Hilir': '0,20 – 0,50 mg/L (Sesuai Permenkes No. 2/2023)',
      'Parameter pH & Kekeruhan': 'pH 7,2–7,5 • Turbidity < 0,5 NTU • E. Coli 0/100 mL',
      'Kontrol Dosing': 'Closed-Loop PID dari PLC Schneider Modicon',
    },
    referenceImage: 'images/uji.jpeg',
    referenceCaption: 'Verifikasi berkala sampel kualitas air minum SPAM Umbulan di laboratorium terakreditasi PT SUCOFINDO.',
  },
  {
    id: 'main-pump-hall',
    order: 6,
    code: 'PG-02',
    stageId: 'pengolahan',
    title: 'Stasiun Pompa Utama KSB RDLO 350-575B (9 Unit)',
    subtitle: '8 Duty + 1 Standby • @ 500 L/s • Motor 450 kW / 380 V • Split-Case Volute',
    kmLabel: 'KM 0.20',
    elevationLabel: '+31,2 mdpl',
    worldPosition: [-12.5, 1.8, 0.2],
    cameraPosition: [-13.2, 5.8, 7.5],
    cameraTarget: [-12.5, 1.7, 0.0],
    fluidProcessDescription:
      'Sembilan unit pompa sentrifugal horizontal axially-split double-suction KSB RDLO disusun paralel menyuplai total 4.000 L/s ke manifold kolektor DN 1800. Impeller isap ganda menyeimbangkan gaya aksial poros, sementara check valve berperedam hidraulik mencegah putaran balik saat pompa berhenti.',
    mechanicalParts: [
      {
        name: 'Pompa KSB RDLO 350-575B Axially-Split Volute',
        role: 'Membangkitkan head tekan ~12,4 bar dengan efisiensi hidraulik puncak >88%',
        spec: 'Casing Belah Horizontal Besi Cor Nodular + Double-Entry Impeller',
      },
      {
        name: 'Motor Induksi 450 kW & Spacer Shaft Coupling',
        role: 'Menggerakkan poros pompa pada ~1.480 RPM melalui kopling fleksibel berpelindung',
        spec: '380V 3-Phase IE3/IE4 Motor + Flexible Disc Coupling',
      },
      {
        name: 'Eccentric Reducer, Check Valve, Butterfly Valve & Dismantling Joint',
        role: 'Rangkaian mekanis isap/tekan lengkap untuk operasi aman & kemudahan bongkar-pasang',
        spec: 'Flat-Top Eccentric Suction + Counterweight Swing Check + Motorized BFV',
      },
      {
        name: 'Overhead EOT Bridge Crane 16 Ton & Concrete Thrust Block',
        role: 'Crane gantung untuk angkat casing/motor serta blok beton penahan gaya dorong manifold',
        spec: 'Single-Girder 16T Hoist + Angkur Beton Bertulang Manifold',
      },
    ],
    technicalSpecs: {
      'Model Pompa Utama': 'KSB RDLO 350-575B SC1 G O',
      'Konfigurasi & Kapasitas': '9 Unit (8 Duty + 1 Standby) × 500 L/detik = 4.000 L/detik',
      'Daya & Tegangan Motor': '450 kW per unit • 380 V AC 3-Fasa 50 Hz',
      'Tekanan Discharge Nominal': '12,4 bar (126 m kolom air)',
    },
    referenceImage: 'images/booster.jpeg',
    referenceCaption: 'Ruang pompa split-case KSB dengan motor elektrik, manifold biru, dismantling joint, dan overhead crane 16T.',
  },
  {
    id: 'mcc-vfd-plc',
    order: 7,
    code: 'PG-03',
    stageId: 'pengolahan',
    title: 'Galeri Panel MCC 1.000 A, VFD & PLC Schneider Electric',
    subtitle: 'Distribusi Daya 380 V, Soft-Ramping Frekuensi 35–50 Hz & Otomasi Stasiun',
    kmLabel: 'KM 0.22',
    elevationLabel: '+34,5 mdpl (Mezzanine)',
    worldPosition: [-12.5, 3.5, -4.3],
    cameraPosition: [-12.5, 5.4, 1.0],
    cameraTarget: [-12.5, 3.4, -4.1],
    fluidProcessDescription:
      'Terletak di lantai mezzanine bebas banjir di atas ruang pompa. Variable Frequency Drive (VFD) mengatur putaran motor secara halus (35–50 Hz) sehingga mencegah lonjakan arus start (inrush current) di panel 1.000 A sekaligus mencegah kejutan tekanan hidraulik saat sinkronisasi paralel 8 unit pompa.',
    mechanicalParts: [
      {
        name: 'Cubicle Panel MCC Rating 1.000 A / Unit',
        role: 'Proteksi hubung singkat, beban lebih termal, dan pemutus daya ACB/MCCB tiap motor 450 kW',
        spec: 'Form 4b Compartmentalized Switchgear • Copper Busbar 1.000 A',
      },
      {
        name: 'Variable Frequency Drive (VFD Inverter)',
        role: 'Mengatur frekuensi & torsi pompa mengikuti kebutuhan debit curah real-time',
        spec: 'Schneider Altivar Process Drive • Harmonic Filter THD < 5%',
      },
      {
        name: 'PLC Modicon Redundant & HMI SCADA Server',
        role: 'Otomasi sekuens duty/standby auto-changeover, interlock proteksi, dan akuisisi data 18 RTU',
        spec: 'Schneider Electric Modicon PLC + Industrial Ethernet / FO Ring',
      },
    ],
    technicalSpecs: {
      'Vendor Sistem Otomasi': 'Schneider Electric',
      'Rating Panel per Pompa': '1.000 Ampere @ 380 V (Arus Beban Penuh ~845–865 A)',
      'Rentang Modulasi VFD': '35,0 – 50,0 Hz (Hukum Afinitas Pompa Q ∝ N, H ∝ N²)',
      'Proteksi Interlock': 'Low Wet-Well Level, High Discharge Pressure, Bearing Temp & Vibration',
    },
  },
  {
    id: 'surge-vessel',
    order: 8,
    code: 'PG-04',
    stageId: 'pengolahan',
    title: 'Hydropneumatic Surge Vessel (Anti-Water Hammer)',
    subtitle: 'Bejana Tekan Bantalan Udara & Kompresor Peredam Gelombang Kejut',
    kmLabel: 'KM 0.30',
    elevationLabel: '+31,5 mdpl',
    worldPosition: [-5.5, 3.6, -1.7],
    cameraPosition: [-3.0, 6.8, 6.2],
    cameraTarget: [-5.5, 3.2, -1.5],
    fluidProcessDescription:
      'Apabila terjadi pemadaman listrik mendadak (pump trip) atau penutupan katup cepat pada debit 4.000 L/s di pipa sepanjang 97 km, inersia kolom air memicu gelombang vakum diikuti balikkan tekanan ekstrem (water hammer). Bantalan udara bertekanan di puncak Surge Vessel langsung berekspansi mendorong air masuk ke pipa utama untuk mencegah kolaps vakum, lalu menyerap gelombang tekan balik secara aman.',
    mechanicalParts: [
      {
        name: 'Vertical Domed Pressure Vessel (ASME Sec. VIII)',
        role: 'Menyimpan volume air cadangan dan bantalan udara bertekanan tinggi',
        spec: 'Carbon Steel Pressure Vessel Cat Putih + Pedestal Skirt Beton',
      },
      {
        name: 'Nozzle Pipa Cabang Flensa Biru & Non-Slam Differential Orifice',
        role: 'Menghasilkan resistansi asimetris: keluar bebas saat vakum, teredam saat gelombang balik',
        spec: 'Flanged Steel Elbow Branch DN 1000 ke Header DN 1800',
      },
      {
        name: 'Air Compressor Skid, Receiver Tank & Level Sight Glass',
        role: 'Mengisi ulang dan menjaga rasio tinggi bantalan udara-air secara otomatis',
        spec: 'High-Pressure Air Compressor + Vertical Air Receiver + Solenoid Valve',
      },
    ],
    technicalSpecs: {
      'Fungsi Hidraulik': 'Proteksi Transien Positif (Overpressure) & Negatif (Sub-Atmospheric)',
      'Tekanan Kerja Bejana': '12,0 – 16,0 bar (Desain Tekanan Uji 21 bar)',
      'Kelengkapan Keselamatan': 'Dual Spring Safety Relief Valve, Tangga Sangkar Kuning & Level Transmitter',
      'Waktu Respons Transien': 'Instan (< 50 milidetik secara pasif hidropneumatik)',
    },
    referenceImage: 'images/spam_umbulan_facility.jpg',
    referenceCaption: 'Bejana Surge Tank vertikal putih SPAM Umbulan dengan pipa baja biru, tangga kuning, dan kanopi kompresor udara.',
  },
  {
    id: 'transmission-pipe-iccp',
    order: 9,
    code: 'TR-01',
    stageId: 'transmisi',
    title: 'Pipa Transmisi Baja Karbon Berlapis & Proteksi Katodik',
    subtitle: 'Jaringan Utama 97 KM (DN 1800 → DN 1100), Flensa Baut & Dismantling Joint',
    kmLabel: 'KM 2.5 – 77.0',
    elevationLabel: '+29,0 s.d. +6,0 mdpl',
    worldPosition: [1.2, 1.5, 0.0],
    cameraPosition: [1.2, 4.1, 5.6],
    cameraTarget: [1.2, 1.4, 0.0],
    fluidProcessDescription:
      'Air minum curah mengalir di dalam sistem perpipaan tertutup rapat sepanjang 97 km melintasi koridor jalan nasional dan ruang milik jalan tol. Diameter mengecil secara bertahap (1.800 → 1.600 → 1.400 → 1.200 → 1.100 mm) seiring berkurangnya debit kumulatif setelah disadap di tiap Rumah Meter agar kecepatan alir tetap optimal (1,2–1,8 m/s).',
    mechanicalParts: [
      {
        name: 'Dinding Pipa Baja Karbon Multi-Lapis & Segmen GRP',
        role: 'Menahan tekanan internal hingga 14,5 bar dan beban tanah/lalu lintas di atasnya',
        spec: 'API 5L / AWWA C200 Steel + Internal Food-Grade Mortar/Epoxy + External 3LPE',
      },
      {
        name: 'Bolted Ring Flange, EPDM Gasket & Tie-Rod Dismantling Joint',
        role: 'Sambungan mekanis kedap tekanan tinggi serta kompensasi muai-susut aksial pada chamber',
        spec: 'PN16 Welded-Neck Flange + Baut Baja High-Tensile ASTM A193 B7',
      },
      {
        name: 'Impressed Current Cathodic Protection (ICCP) Post',
        role: 'Mengalirkan arus searah protektif guna menghentikan reaksi elektrokimia korosi tanah',
        spec: 'Transformer-Rectifier Panel + Anode Bed (Potensial < -850 mV CSE)',
      },
    ],
    technicalSpecs: {
      'Panjang Total Koridor': '±93,7 – 97,0 Kilometer (Pasuruan → Sidoarjo → Surabaya → Gresik)',
      'Gradasi Diameter': 'DN 1800 • DN 1600 • DN 1400 • DN 1200 • DN 1100 mm',
      'Rentang Tekanan Operasi': '4,5 – 14,5 bar',
      'Umur Layan Desain': '> 50 Tahun (Lining Internal + Coating 3LPE + ICCP)',
    },
    referenceImage: 'images/tbm.jpeg',
    referenceCaption: 'Rapat koordinasi operasional harian PT META dengan peta koridor pipa transmisi 97 km di ruang kendali.',
  },
  {
    id: 'air-washout-valves',
    order: 10,
    code: 'TR-02',
    stageId: 'transmisi',
    title: 'Chamber Katup Udara (Air Valve) & Penguras (Washout)',
    subtitle: 'Pelepas Kantong Udara di Titik Puncak & Penguras Sedimen di Titik Lembah',
    kmLabel: 'Sepanjang 97 KM',
    elevationLabel: 'Puncak & Lembah Kontur',
    worldPosition: [7.2, 1.7, 0.0],
    cameraPosition: [7.5, 4.4, 6.0],
    cameraTarget: [7.2, 1.4, 0.0],
    fluidProcessDescription:
      'Pada kontur menanjak, udara terlarut terkumpul di puncak pipa dan dapat mempersempit penampang aliran (air binding). Double-Orifice Air Valve membuang kantong udara bertekanan secara otomatis sekaligus menghisap udara luar saat pipa dikuras agar pipa baja tidak penyok akibat vakum. Di titik terendah, Washout Valve membuang endapan saat pembilasan (flushing).',
    mechanicalParts: [
      {
        name: 'Double-Orifice / Triple-Function Kinetic Air Release Valve',
        role: 'Membuang udara volume besar saat pengisian pipa & gelembung mikro saat operasi penuh',
        spec: 'Ductile Iron Twin-Chamber Float Body PN16 + Isolating Gate Valve DN 200',
      },
      {
        name: 'Inverted Tee & Washout Blow-Off Gate Valve',
        role: 'Menguras habis kolom air segmen pipa menuju kolam peredam energi drainase',
        spec: 'Bottom Tangential Drain Branch DN 300–400 + Rising-Stem Gate Valve',
      },
      {
        name: 'Reinforced Concrete Valve Chamber & Access Manhole',
        role: 'Melindungi unit katup di bawah permukaan tanah dengan akses inspeksi aman',
        spec: 'Precast/Cast-in-Situ RC Box + Heavy-Duty Ductile Iron Manhole Cover',
      },
    ],
    technicalSpecs: {
      'Penempatan Air Valve': 'Setiap titik puncak elevasi & interval ±500–800 m jalur datar',
      'Penempatan Washout': 'Setiap titik terendah kontur & sebelum penyeberangan sungai',
      'Katup Isolasi Seksi': 'Line Butterfly Valve ber-gearbox di dalam chamber beton',
      'Proteksi Anti-Vakum': 'Large Orifice Air Intake otomatis saat tekanan < -0,05 bar',
    },
  },
  {
    id: 'tbm-microtunneling',
    order: 11,
    code: 'TR-03',
    stageId: 'transmisi',
    title: 'TBM Microtunneling Underpass Crossing',
    subtitle: 'Konstruksi Trenchless Pipe-Jacking Menembus Bawah Jalan Tol, Rel & Sungai',
    kmLabel: 'Titik Crossing Tol & Sungai',
    elevationLabel: '-6,5 m di Bawah Muka Jalan',
    worldPosition: [13.2, 1.2, 0.0],
    cameraPosition: [13.5, 4.3, 6.6],
    cameraTarget: [13.2, 1.0, 0.0],
    fluidProcessDescription:
      'Untuk melintasi jalan tol aktif (Pasuruan–Gempol, Surabaya–Gempol, Surabaya–Gresik), jalur kereta api, dan sungai besar tanpa menghentikan lalu lintas maupun merusak struktur permukaan, selubung beton bertulang didorong di belakang kepala bor Tunnel Boring Machine (TBM), lalu pipa baja transmisi dimasukkan di atas sepatu penyangga (casing spacers).',
    mechanicalParts: [
      {
        name: 'Slurry Microtunneling Cutterhead Shield & Jacking Pipe',
        role: 'Mengebor tanah lunak/lempung dengan keseimbangan tekanan lumpur dan membentuk terowongan pelindung',
        spec: 'Reinforced Concrete Jacking Casing Pipe Ø2.200–2.400 mm',
      },
      {
        name: 'HDPE / Stainless Casing Spacers (Skid Runners)',
        role: 'Menyangga pipa baja pembawa secara konsentris dan mengisolasi arus proteksi katodik dari beton',
        spec: 'Segmented Dielectric Casing Insulator Spacers',
      },
      {
        name: 'Annular End-Seal Boot & Leak Detection Drain',
        role: 'Menutup celah ujung selubung terhadap air tanah luar',
        spec: 'EPDM Pull-On End Seal dengan Klem Pita SS316',
      },
    ],
    technicalSpecs: {
      'Metode Konstruksi': 'Trenchless Slurry-Shield Microtunneling / Pipe Jacking',
      'Lokasi Aplikasi': 'Crossing Ruas Tol Jatim, Jalur KA, dan Sungai Porong/Brantas',
      'Kedalaman Penanaman': '4,5 – 9,0 meter di bawah permukaan jalan/dasar sungai',
      'Isolasi Elektrik': 'Dielectric Casing Spacer mencegah short-circuit ICCP',
    },
  },
  {
    id: 'booster-station',
    order: 12,
    code: 'TR-04',
    stageId: 'transmisi',
    title: 'Stasiun Pompa Booster Hilir & Telemetri FO SCADA',
    subtitle: '5 Unit × 250 L/s KSB High-Head (4 Duty + 1 Standby) Menuju Gresik',
    kmLabel: 'KM 82.6 – 87.3',
    elevationLabel: '+5,5 mdpl → Dorong ke +24 mdpl Giri',
    worldPosition: [19.4, 1.7, 0.0],
    cameraPosition: [20.0, 5.1, 6.6],
    cameraTarget: [19.4, 1.5, -0.2],
    fluidProcessDescription:
      'Setelah menempuh >80 km dan menyuplai Pasuruan, Sidoarjo, serta Surabaya Selatan, tekanan garis hidraulik menurun akibat kehilangan gesek pipa, sementara titik akhir Reservoir Giri di Gresik berada di perbukitan pesisir. Stasiun Pompa Booster menaikkan kembali tekanan dari ~5,5 bar menjadi ~9,8 bar untuk mendorong debit hingga KM 97.',
    mechanicalParts: [
      {
        name: '5 Unit Pompa Sentrifugal KSB Split-Case Booster',
        role: 'Menaikkan head hidraulik aliran hilir menuju koridor Surabaya Barat & Kabupaten Gresik',
        spec: '4 Duty + 1 Standby @ 250 L/s • Motor 450 kW / 380 V • Panel MCC 1.000 A',
      },
      {
        name: 'Suction Break/Balancing Tank & Booster Surge Vessel',
        role: 'Mencegah tarikan tekanan negatif pada pipa hulu dan meredam water hammer segmen Gresik',
        spec: 'RC Suction Tank + Horizontal/Vertical Steel Surge Vessel',
      },
      {
        name: 'Jaringan Kabel Fiber Optik (FO) & Master SCADA Room',
        role: 'Menyinkronkan putaran VFD pompa booster dengan bukaan 18 Rumah Meter secara real-time',
        spec: 'Single-Mode Fiber Optic Backbone Sejajar Pipa + Schneider SCADA',
      },
    ],
    technicalSpecs: {
      'Kapasitas Desain Booster': '1.000 – 1.250 L/detik (4 Duty × 250 L/s + 1 Standby)',
      'Kenaikan Tekanan (Boost)': 'Suction ~5,5 bar → Discharge ~9,8 bar',
      'Sistem Kontrol': 'PLC Modicon + VFD 35–50 Hz Tersinkronisasi Ruang Kontrol Utama',
      'Target Suplai Hilir': 'Surabaya Barat (Alas Malang) & Reservoir Giri Kab. Gresik',
    },
    referenceImage: 'images/booster.jpeg',
    referenceCaption: 'Lima jajaran pompa sentrifugal split-case biru & motor teal di ruang stasiun pompa SPAM Umbulan.',
  },
  {
    id: 'rumah-meter-chamber',
    order: 13,
    code: 'HL-RM',
    stageId: 'hilir',
    title: 'Chamber Rumah Meter Custody Transfer (RM 01 – RM 18)',
    subtitle: 'Flowmeter Elektromagnetik, Strainer, PRV/FCV Bermotor & Panel RTU',
    kmLabel: '18 Titik (KM 2.5 – KM 97.0)',
    elevationLabel: 'Titik Serah Terima Air Minum Curah',
    worldPosition: [27.2, 1.4, 0.0],
    cameraPosition: [27.4, 4.3, 5.8],
    cameraTarget: [27.2, 1.1, 0.0],
    fluidProcessDescription:
      'Merupakan titik transaksi hukum & teknis (Custody Transfer) antara BUP PT Meta Adhya Tirta Umbulan dengan PT Air Bersih Jatim (Perseroda) / PDAM. Air melewati saringan pelindung, diukur debit & volume kumulatifnya secara ultra-akurat tanpa hambatan mekanis oleh Electromagnetic Flowmeter, lalu diturunkan tekanannya oleh PRV/FCV sesuai kuota alokasi daerah.',
    mechanicalParts: [
      {
        name: 'Inlet Butterfly Valve & Flanged Basket/Y-Strainer',
        role: 'Mengisolasi jalur cabang offtake dan menahan partikel kerak sebelum masuk instrumen ukur',
        spec: 'PN16 Flanged BFV + Perforated SS316 Mesh Strainer',
      },
      {
        name: 'Custody-Transfer Electromagnetic Flowmeter',
        role: 'Mengukur laju aliran berdasarkan Hukum Induksi Faraday dengan akurasi ±0,2% untuk penagihan AMC',
        spec: 'Full-Bore Flanged Magmeter IP68 + SS316 Grounding Rings + Digital Totalizer',
      },
      {
        name: 'Motorized Flow / Pressure Reducing Control Valve (PRV/FCV)',
        role: 'Menurunkan tekanan pipa transmisi (6–12 bar) ke tekanan aman reservoir PDAM (2–3,5 bar) & membatasi kuota debit',
        spec: 'Globe-Pattern Diaphragm/Piston Control Valve + Pilot Loop & Electric Actuator',
      },
      {
        name: 'Sealed Calibration Bypass Line & Panel RTU Telemetry',
        role: 'Jalur putar bersegel saat verifikasi tera meter serta pengiriman data detik-ke-detik ke SCADA pusat',
        spec: 'Bypass Spool + Lockable Gate Valve + Schneider RTU Backup UPS',
      },
    ],
    technicalSpecs: {
      'Jumlah Stasiun Rumah Meter': '18 Titik Offtake (RM 01 Winongan s.d. RM 18 Giri Gresik)',
      'Akurasi Custody Flowmeter': '±0,2% bacaan (Standar OIML R49 / ISO 4064)',
      'Instrumen Pendamping': 'Inlet/Outlet Pressure Transmitter, Sampling Tap Klorin & Tamper Door Switch',
      'Komunikasi Data': 'Fiber Optik Utama + Redundansi Seluler GSM/VPN Terenkripsi',
    },
  },
  {
    id: 'gfs-reservoir',
    order: 14,
    code: 'HL-RS',
    stageId: 'hilir',
    title: 'Offtake Balancing Reservoir (GFS Permastore Tank)',
    subtitle: 'Tangki Silinder Baut Glass-Fused-to-Steel 1.000–6.000 m³ & Trimming Klorin',
    kmLabel: 'Zona Offtake Kab/Kota',
    elevationLabel: 'Penyeimbang Beban Puncak Harian',
    worldPosition: [34.2, 3.0, -1.5],
    cameraPosition: [35.6, 6.6, 6.6],
    cameraTarget: [34.2, 2.6, -1.3],
    fluidProcessDescription:
      'Suplai dari pipa transmisi SPAM Umbulan bersifat konstan 24 jam, sedangkan konsumsi rumah tangga melonjak tajam pada pagi (05.00–08.00) dan sore hari (16.00–19.00). Balancing Reservoir menampung surplus air malam hari untuk dilepas saat jam puncak, dilengkapi Altitude Valve penutup otomatis saat penuh serta injeksi trimming klorin bila diperlukan.',
    mechanicalParts: [
      {
        name: 'Glass-Fused-to-Steel (GFS) Bolted Cylindrical Shell',
        role: 'Dinding baja berlapis kaca porselen lebur suhu 850°C yang higienis, bebas karat & kedap sempurna',
        spec: 'Cobalt-Blue Enamel Steel Panels + High-Strength Bolted Seams + Mastic Sealant',
      },
      {
        name: 'Swan-Neck Inlet Riser, Altitude Valve & Overflow Pipe',
        role: 'Memasukkan air dari bagian atas/bawah dengan kontrol level otomatis dan pipa pelimpah darurat',
        spec: 'Pipa Baja Cat Biru Eksternal + Hydraulic Altitude Control Valve',
      },
      {
        name: 'Roof Mushroom Vent, Caged Ladder & Booster Chlorinator',
        role: 'Sirkulasi udara berfilter serangga di atap tangki serta penyesuaian akhir sisa klor bebas ≥0,2 mg/L',
        spec: 'Screened Breather Vent + Tangga Sangkar Galvanis + Dosing Pump Hilir',
      },
    ],
    technicalSpecs: {
      'Kapasitas Unit Reservoir': '1.000 m³ hingga 6.000 m³ per lokasi offtake utama',
      'Standar Konstruksi Tangki': 'AWWA D103 / EN ISO 28765 Glass-Fused-to-Steel',
      'Waktu Tinggal Rata-Rata': '4 – 8 Jam (Rotasi Sirkulasi Inlet-Outlet Anti-Stagnasi)',
      'Sisa Klor Keluar Reservoir': '0,25 – 0,40 mg/L siap masuk jaringan PDAM',
    },
    referenceImage: 'images/pdam.webp',
    referenceCaption: 'Tangki reservoir silinder Glass-Fused-to-Steel (Permastore) biru tua beserta pipa transmisi biru dan bejana tekan di titik offtake SPAM Umbulan.',
  },
  {
    id: 'regional-manifold',
    order: 15,
    code: 'HL-JD',
    stageId: 'hilir',
    title: 'Manifold Jaringan Distribusi Utama (JDU) 5 Wilayah + PIER',
    subtitle: 'Pemanfaatan 4.000 L/s untuk 310.000 Sambungan Rumah (1,3 Juta Jiwa)',
    kmLabel: 'KM 2.5 – KM 97.0 (5 Kab/Kota)',
    elevationLabel: 'Layanan Pelanggan & Kawasan Industri',
    worldPosition: [40.5, 1.2, 0.3],
    cameraPosition: [43.2, 5.2, 6.8],
    cameraTarget: [40.2, 1.0, 0.2],
    fluidProcessDescription:
      'Tahap pemanfaatan akhir di mana air minum curah yang telah diserahterimakan melalui PT Air Bersih Jatim (Perseroda) disalurkan ke Jaringan Distribusi Utama (JDU) lima Perumda Air Minum kabupaten/kota serta Kawasan Industri PIER menggunakan pipa DCIP dan HDPE menuju ratusan ribu sambungan rumah tangga dan industri strategis.',
    mechanicalParts: [
      {
        name: 'Regional Distribution Header & 6 Metered Branch Feeders',
        role: 'Membagi aliran terukur menuju 5 wilayah administrasi Jawa Timur dan kawasan industri PIER',
        spec: 'Flanged Steel Manifold Header + Individual Branch Butterfly Valves',
      },
      {
        name: 'Transisi Pipa Distribusi DCIP & Butt-Fused HDPE',
        role: 'Menyalurkan air dari reservoir offtake ke zona DMA (District Metered Area) perkotaan',
        spec: 'Ductile Cast Iron Pipe (ISO 2531) & HDPE PE-100 PN10/PN12.5',
      },
      {
        name: 'District Pressure & NRW Monitoring Sensors',
        role: 'Menjaga tekanan pelayanan pelanggan 1,5–3,0 bar dan menekan kehilangan air (Non-Revenue Water)',
        spec: 'DMA Smart Logger + Pressure Sustaining Valve',
      },
    ],
    technicalSpecs: {
      'Kabupaten Sidoarjo': '1.200 L/detik (Perumda Delta Tirta • 30,0%)',
      'Kota Surabaya': '1.000 L/detik (Perumda Surya Sembada • 25,0%)',
      'Kabupaten Gresik': '1.000 L/detik (Perumda Giri Tirta • 25,0%)',
      'Kab. & Kota Pasuruan + PIER': '410 + 110 + 280 L/detik (Total 800 L/detik • 20,0%)',
      'Total Dampak Sosial-Ekonomi': '4.000 L/detik • ±310.000 SR • ±1,3 Juta Jiwa Terlayani',
    },
  },
];

export const REGIONAL_ALLOCATIONS: readonly RegionalAllocationSpec[] = [
  {
    key: 'sidoarjo',
    label: 'Kabupaten Sidoarjo',
    offtakerEntity: 'Perumda Delta Tirta Sidoarjo',
    allocationLps: 1200,
    sharePercent: 30.0,
    estimatedConnectionsSr: 93_000,
    colorHex: '#0ea5e9',
    rmCodes: ['RM_08', 'RM_09', 'RM_10', 'RM_11', 'RM_12', 'RM_13', 'RM_14'],
  },
  {
    key: 'surabaya',
    label: 'Kota Surabaya',
    offtakerEntity: 'Perumda Surya Sembada Kota Surabaya',
    allocationLps: 1000,
    sharePercent: 25.0,
    estimatedConnectionsSr: 77_500,
    colorHex: '#3b82f6',
    rmCodes: ['RM_15', 'RM_16', 'RM_17'],
  },
  {
    key: 'gresik',
    label: 'Kabupaten Gresik',
    offtakerEntity: 'Perumda Giri Tirta Kabupaten Gresik',
    allocationLps: 1000,
    sharePercent: 25.0,
    estimatedConnectionsSr: 77_500,
    colorHex: '#6366f1',
    rmCodes: ['RM_18'],
  },
  {
    key: 'kab_pasuruan',
    label: 'Kabupaten Pasuruan',
    offtakerEntity: 'Perumda Giri Nawa Tirta Kab. Pasuruan',
    allocationLps: 410,
    sharePercent: 10.25,
    estimatedConnectionsSr: 31_800,
    colorHex: '#10b981',
    rmCodes: ['RM_01', 'RM_02', 'RM_05', 'RM_06'],
  },
  {
    key: 'pier_ptab',
    label: 'Kawasan Industri PIER & PTAB',
    offtakerEntity: 'PT Air Bersih Jatim (Perseroda) — PIER & Koridor Industri',
    allocationLps: 280,
    sharePercent: 7.0,
    estimatedConnectionsSr: 21_700,
    colorHex: '#f59e0b',
    rmCodes: ['RM_04', 'RM_07'],
  },
  {
    key: 'kota_pasuruan',
    label: 'Kota Pasuruan',
    offtakerEntity: 'Perumda Tirta Umbulan Kota Pasuruan',
    allocationLps: 110,
    sharePercent: 2.75,
    estimatedConnectionsSr: 8_500,
    colorHex: '#14b8a6',
    rmCodes: ['RM_03'],
  },
];

export const OFFTAKE_STATIONS: readonly OfftakeStationSpec[] = [
  {
    index: 1,
    code: 'RM_01',
    name: 'RM 01 • Winongan',
    km: 2.5,
    trunkDiameterMm: 1800,
    branchDiameterMm: 250,
    region: 'kab_pasuruan',
    offtakerName: 'Perumda Giri Nawa Tirta (Winongan)',
    designFlowLps: 65,
    nominalInletBar: 12.2,
    regulatedOutletBar: 2.8,
    elevationMdpl: 29,
  },
  {
    index: 2,
    code: 'RM_02',
    name: 'RM 02 • Pohjentrek',
    km: 7.8,
    trunkDiameterMm: 1800,
    branchDiameterMm: 300,
    region: 'kab_pasuruan',
    offtakerName: 'Perumda Giri Nawa Tirta (Pohjentrek)',
    designFlowLps: 95,
    nominalInletBar: 11.8,
    regulatedOutletBar: 2.8,
    elevationMdpl: 22,
  },
  {
    index: 3,
    code: 'RM_03',
    name: 'RM 03 • Pleret',
    km: 12.3,
    trunkDiameterMm: 1800,
    branchDiameterMm: 350,
    region: 'kota_pasuruan',
    offtakerName: 'Perumda Tirta Umbulan Kota Pasuruan',
    designFlowLps: 110,
    nominalInletBar: 11.4,
    regulatedOutletBar: 2.6,
    elevationMdpl: 14,
  },
  {
    index: 4,
    code: 'RM_04',
    name: 'RM 04 • PIER Rembang',
    km: 17.5,
    trunkDiameterMm: 1800,
    branchDiameterMm: 400,
    region: 'pier_ptab',
    offtakerName: 'PTAB Jatim • Kawasan Industri PIER',
    designFlowLps: 180,
    nominalInletBar: 10.9,
    regulatedOutletBar: 3.2,
    elevationMdpl: 12,
  },
  {
    index: 5,
    code: 'RM_05',
    name: 'RM 05 • Bangil',
    km: 23.2,
    trunkDiameterMm: 1600,
    branchDiameterMm: 350,
    region: 'kab_pasuruan',
    offtakerName: 'Perumda Giri Nawa Tirta (Bangil)',
    designFlowLps: 130,
    nominalInletBar: 10.3,
    regulatedOutletBar: 2.8,
    elevationMdpl: 10,
  },
  {
    index: 6,
    code: 'RM_06',
    name: 'RM 06 • Gempol',
    km: 31.9,
    trunkDiameterMm: 1600,
    branchDiameterMm: 350,
    region: 'kab_pasuruan',
    offtakerName: 'Perumda Giri Nawa Tirta (Gempol)',
    designFlowLps: 120,
    nominalInletBar: 9.7,
    regulatedOutletBar: 2.8,
    elevationMdpl: 11,
  },
  {
    index: 7,
    code: 'RM_07',
    name: 'RM 07 • Porong PTAB',
    km: 38.4,
    trunkDiameterMm: 1600,
    branchDiameterMm: 300,
    region: 'pier_ptab',
    offtakerName: 'PT Air Bersih Jatim (Koridor Porong)',
    designFlowLps: 100,
    nominalInletBar: 9.1,
    regulatedOutletBar: 3.0,
    elevationMdpl: 8,
  },
  {
    index: 8,
    code: 'RM_08',
    name: 'RM 08 • Porong PDAM',
    km: 40.1,
    trunkDiameterMm: 1600,
    branchDiameterMm: 400,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Porong)',
    designFlowLps: 150,
    nominalInletBar: 8.9,
    regulatedOutletBar: 2.7,
    elevationMdpl: 8,
  },
  {
    index: 9,
    code: 'RM_09',
    name: 'RM 09 • Tanggulangin',
    km: 46.5,
    trunkDiameterMm: 1400,
    branchDiameterMm: 400,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Tanggulangin)',
    designFlowLps: 150,
    nominalInletBar: 8.4,
    regulatedOutletBar: 2.7,
    elevationMdpl: 7,
  },
  {
    index: 10,
    code: 'RM_10',
    name: 'RM 10 • Candi',
    km: 52.0,
    trunkDiameterMm: 1400,
    branchDiameterMm: 400,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Candi)',
    designFlowLps: 160,
    nominalInletBar: 7.9,
    regulatedOutletBar: 2.7,
    elevationMdpl: 6,
  },
  {
    index: 11,
    code: 'RM_11',
    name: 'RM 11 • Sidoarjo Kota',
    km: 56.8,
    trunkDiameterMm: 1400,
    branchDiameterMm: 500,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Pusat Kota)',
    designFlowLps: 220,
    nominalInletBar: 7.5,
    regulatedOutletBar: 2.8,
    elevationMdpl: 6,
  },
  {
    index: 12,
    code: 'RM_12',
    name: 'RM 12 • Buduran',
    km: 61.4,
    trunkDiameterMm: 1400,
    branchDiameterMm: 400,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Buduran)',
    designFlowLps: 170,
    nominalInletBar: 7.1,
    regulatedOutletBar: 2.7,
    elevationMdpl: 5,
  },
  {
    index: 13,
    code: 'RM_13',
    name: 'RM 13 • Gedangan',
    km: 66.0,
    trunkDiameterMm: 1400,
    branchDiameterMm: 450,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Gedangan)',
    designFlowLps: 175,
    nominalInletBar: 6.7,
    regulatedOutletBar: 2.7,
    elevationMdpl: 5,
  },
  {
    index: 14,
    code: 'RM_14',
    name: 'RM 14 • Waru',
    km: 71.5,
    trunkDiameterMm: 1400,
    branchDiameterMm: 450,
    region: 'sidoarjo',
    offtakerName: 'Perumda Delta Tirta (Waru)',
    designFlowLps: 175,
    nominalInletBar: 6.3,
    regulatedOutletBar: 2.7,
    elevationMdpl: 5,
  },
  {
    index: 15,
    code: 'RM_15',
    name: 'RM 15 • Wonocolo',
    km: 77.2,
    trunkDiameterMm: 1200,
    branchDiameterMm: 600,
    region: 'surabaya',
    offtakerName: 'Perumda Surya Sembada (Surabaya Selatan)',
    designFlowLps: 350,
    nominalInletBar: 5.9,
    regulatedOutletBar: 2.9,
    elevationMdpl: 5,
  },
  {
    index: 16,
    code: 'RM_16',
    name: 'RM 16 • Putat Gede',
    km: 82.6,
    trunkDiameterMm: 1200,
    branchDiameterMm: 600,
    region: 'surabaya',
    offtakerName: 'Perumda Surya Sembada (Surabaya Barat)',
    designFlowLps: 350,
    nominalInletBar: 5.5,
    regulatedOutletBar: 2.9,
    elevationMdpl: 6,
  },
  {
    index: 17,
    code: 'RM_17',
    name: 'RM 17 • Alas Malang',
    km: 87.3,
    trunkDiameterMm: 1200,
    branchDiameterMm: 500,
    region: 'surabaya',
    offtakerName: 'Perumda Surya Sembada (Koridor Barat)',
    designFlowLps: 300,
    nominalInletBar: 9.6,
    regulatedOutletBar: 3.0,
    elevationMdpl: 9,
  },
  {
    index: 18,
    code: 'RM_18',
    name: 'RM 18 • Giri Gresik',
    km: 97.0,
    trunkDiameterMm: 1100,
    branchDiameterMm: 800,
    region: 'gresik',
    offtakerName: 'Perumda Giri Tirta (Reservoir Giri Gresik)',
    designFlowLps: 1000,
    nominalInletBar: 6.8,
    regulatedOutletBar: 3.2,
    elevationMdpl: 24,
  },
];

export const OVERVIEW_CAMERA = {
  position: [-1.5, 14.8, 46.5] as const,
  target: [0.5, 2.6, -2.0] as const,
};
