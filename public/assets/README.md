# Folder Sprite — Legenda Mah Gunung

Folder ini disiapkan agar sprite karakter, badak, bangunan, dan properti mudah diganti tanpa mengubah logika permainan.

Saat ini permainan memuat ilustrasi bawaan dari `/assets/aistudio/` (dengan penghapusan latar hijau otomatis) serta sprite bangunan & warga ilustratif yang digambar langsung secara prosedural agar seluruh elemen tampil serasi tanpa error 404.

Untuk mengganti aset di `src/game/assets.ts`, cukup ubah path pada konstanta `ASSET_PATHS`:
- `eyang`: sprite Eyang Setia Tirta Wiguna (transparan PNG atau chroma hijau)
- `rhino`: sprite Badak Jawa bercula satu
- `bamboo`: senjata bambu kuning
- `propsSheet`: lembar properti berisi lampu minyak (atas), pagar kayu (tengah), rumpun bambu (bawah)
- `menuBackdrop`: ilustrasi latar layar menu
- `loadingEye`: ilustrasi latar layar memuat (mata badak amber)
- `victoryArt`: ilustrasi layar menang
- `defeatArt`: ilustrasi layar kalah
