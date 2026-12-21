export const API_ENDPOINTS = [
  {
    id: 'penerbangan',
    method: 'GET',
    path: '/api/penerbangan',
    title: 'Daftar Seluruh Penerbangan',
    desc: 'Mengembalikan daftar jadwal penerbangan yang tersedia urut berdasarkan ID.',
    params: [],
  },
  {
    id: 'destinationAirline',
    method: 'GET',
    path: '/api/penerbangan/destinationAirline',
    title: 'Cari Penerbangan (Asal, Tujuan, Maskapai)',
    desc: 'Menyaring jadwal berdasarkan query parameter wajib source dan destination, serta opsional airline.',
    params: [
      { name: 'source', type: 'string', required: true, desc: 'Kota keberangkatan (contoh: Makassar)' },
      { name: 'destination', type: 'string', required: true, desc: 'Kota tujuan (contoh: Jakarta)' },
      { name: 'airline', type: 'string', required: false, desc: 'Nama maskapai (contoh: Garuda Indonesia)' },
    ],
  },
  {
    id: 'cities',
    method: 'GET',
    path: '/api/cities',
    title: 'Daftar Kota & Kode Bandara',
    desc: 'Mengembalikan daftar kota penerbangan Indonesia beserta kode singkatnya.',
    params: [],
  },
  {
    id: 'airlines',
    method: 'GET',
    path: '/api/airlines',
    title: 'Daftar Maskapai Penerbangan',
    desc: 'Mengembalikan daftar maskapai yang terdaftar pada sistem JagoanTerbang.',
    params: [],
  },
];

export function createInitialJagoanState() {
  return {
    activeView: 'overview',
    user: {
      name: 'Developer Demo',
      email: 'dev@jagoanterbang.local',
      token: '4|JaaUhC1pXaOYkq0R2Eth9fRWlOjroGWvLzyQVhlM6cfe5282',
    },
    cities: [
      { id: 1, city: 'Makassar', kode: 'UPG' },
      { id: 2, city: 'Jakarta', kode: 'CGK' },
      { id: 3, city: 'Surabaya', kode: 'SUB' },
      { id: 4, city: 'Denpasar', kode: 'DPS' },
      { id: 5, city: 'Balikpapan', kode: 'BPN' },
      { id: 6, city: 'Manado', kode: 'MDC' },
      { id: 7, city: 'Mataram', kode: 'LOP' },
      { id: 8, city: 'Ambon', kode: 'AMQ' },
    ],
    airlines: [
      { id: 1, airline: 'Garuda Indonesia', kode: 'GA' },
      { id: 2, airline: 'Batik Air', kode: 'ID' },
      { id: 3, airline: 'Citilink', kode: 'QG' },
      { id: 4, airline: 'Lion Air', kode: 'JT' },
      { id: 5, airline: 'Super Air Jet', kode: 'IU' },
      { id: 6, airline: 'Sriwijaya Air', kode: 'SJ' },
    ],
    flights: [
      { id: 1, Date_of_Journey: '2026-12-22', source: 'Makassar', destination: 'Jakarta', Transit: 'Langsung', dep_time: '06:30:00', Arrival_time: '08:05:00', Airline: 'Garuda Indonesia', flight_number: 'GA-605', price: 1485000 },
      { id: 2, Date_of_Journey: '2026-12-22', source: 'Makassar', destination: 'Jakarta', Transit: 'Langsung', dep_time: '09:15:00', Arrival_time: '10:50:00', Airline: 'Batik Air', flight_number: 'ID-6281', price: 1210000 },
      { id: 3, Date_of_Journey: '2026-12-22', source: 'Makassar', destination: 'Surabaya', Transit: 'Langsung', dep_time: '07:40:00', Arrival_time: '08:15:00', Airline: 'Citilink', flight_number: 'QG-451', price: 895000 },
      { id: 4, Date_of_Journey: '2026-12-22', source: 'Makassar', destination: 'Balikpapan', Transit: 'Langsung', dep_time: '11:20:00', Arrival_time: '12:30:00', Airline: 'Lion Air', flight_number: 'JT-882', price: 765000 },
      { id: 5, Date_of_Journey: '2026-12-23', source: 'Jakarta', destination: 'Denpasar', Transit: 'Langsung', dep_time: '08:25:00', Arrival_time: '11:15:00', Airline: 'Garuda Indonesia', flight_number: 'GA-421', price: 1320000 },
      { id: 6, Date_of_Journey: '2026-12-23', source: 'Jakarta', destination: 'Makassar', Transit: 'Surabaya', dep_time: '13:10:00', Arrival_time: '17:45:00', Airline: 'Super Air Jet', flight_number: 'IU-518', price: 1150000 },
      { id: 7, Date_of_Journey: '2026-12-23', source: 'Surabaya', destination: 'Denpasar', Transit: 'Langsung', dep_time: '14:00:00', Arrival_time: '16:00:00', Airline: 'Citilink', flight_number: 'QG-664', price: 690000 },
      { id: 8, Date_of_Journey: '2026-12-24', source: 'Makassar', destination: 'Manado', Transit: 'Langsung', dep_time: '08:50:00', Arrival_time: '10:35:00', Airline: 'Lion Air', flight_number: 'JT-740', price: 940000 },
      { id: 9, Date_of_Journey: '2026-12-24', source: 'Makassar', destination: 'Ambon', Transit: 'Langsung', dep_time: '05:45:00', Arrival_time: '08:30:00', Airline: 'Batik Air', flight_number: 'ID-6170', price: 1190000 },
      { id: 10, Date_of_Journey: '2026-12-25', source: 'Denpasar', destination: 'Mataram', Transit: 'Langsung', dep_time: '10:15:00', Arrival_time: '10:55:00', Airline: 'Sriwijaya Air', flight_number: 'SJ-272', price: 545000 },
    ],
  };
}
