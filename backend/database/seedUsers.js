const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const seedUsers = async () => {
  try {
    const pemilikHash = await bcrypt.hash('pemilik123', 10);
    const manajerHash = await bcrypt.hash('manajer123', 10);

    // Pastikan constraint role mendukung 'pemilik' dan 'manajer'
    await pool.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');

    // Hapus akun lama 'pengelola' jika masih ada dari skema sebelumnya
    await pool.query("DELETE FROM users WHERE username = 'pengelola' OR role = 'pengelola_stok'");

    await pool.query(
      `INSERT INTO users (nama, username, password_hash, role)
       VALUES 
         ('Pemilik ROKKUS', 'pemilik', $1, 'pemilik'),
         ('Manajer Outlet', 'manajer', $2, 'manajer')
       ON CONFLICT (username) DO UPDATE
       SET nama = EXCLUDED.nama,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role`,
      [pemilikHash, manajerHash]
    );

    await pool.query(
      "ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('pemilik', 'manajer'))"
    );

    console.log('Akun demo berhasil dibuat/diperbarui:');
    console.log('- Pemilik (Akses Penuh) -> username: pemilik | password: pemilik123');
    console.log('- Manajer (Pantau)      -> username: manajer | password: manajer123');
  } catch (error) {
    console.error('Gagal seeding users:', error);
  } finally {
    await pool.end();
  }
};

seedUsers();