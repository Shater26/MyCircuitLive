const ftp = require("basic-ftp");
const { execSync } = require('child_process');
const path = require('path');

async function deployFullApp() {
    console.log("🛠️  Iniciando proceso de Despliegue Total (Frontend + Backend)...");
    
    // 0. Verificar rama actual (Solo permitir master)
    const currentBranch = execSync('git branch --show-current').toString().trim();
    if (currentBranch !== 'master') {
        console.error(`\n❌ ERROR: El despliegue automático solo está permitido desde la rama 'master'.`);
        console.error(`   Estás en la rama '${currentBranch}'.`);
        console.error(`   Por favor, haz merge de tus cambios a 'master' antes de desplegar.\n`);
        return;
    }

    // 1. Compilar el Frontend de React
    console.log("📦 1/3 Compilando React para producción (Building)...");
    try {
        execSync('npm run build', { stdio: 'inherit' });
    } catch (error) {
        console.error("❌ Error compilando el frontend. Abortando subida.", error);
        return;
    }

    const client = new ftp.Client();
    client.ftp.verbose = false; // Cambiar a true si necesitas ver el log detallado del FTP
    
    try {
        console.log("🌐 2/3 Conectando al servidor FTP de InfinityFree...");
        await client.access({
           host: "ftpupload.net",
            user: "if0_41247547",
            password: "oehnlcZSZlfjWQv",
            secure: false
        });
        
        console.log("✅ Conectado exitosamente.");
        await client.cd("htdocs");
        
        // 3. Subir Backend y Frontend (Despliegue limpio)
        console.log("📁 3/3 Sincronizando archivos al servidor...");
        
        console.log("   ➤ Limpiando carpeta htdocs antigua (preservando api/ y .htaccess)...");
        try {
            const list = await client.list();
            for (const item of list) {
                if (item.name !== 'api' && item.name !== '.htaccess' && item.name !== '.' && item.name !== '..') {
                    if (item.isDirectory) {
                        try { await client.removeDir(item.name); } catch(err) { console.log(`     - Fallo al borrar dir ${item.name}`); }
                    } else {
                        try { await client.remove(item.name); } catch(err) { console.log(`     - Fallo al borrar archivo ${item.name}`); }
                    }
                }
            }
        } catch(e) {
            console.log("     (La limpieza falló parcialmente o estaba vacía) ", e.message);
        }

        console.log("   ➤ Subiendo /api/...");
        await client.uploadFromDir(path.join(__dirname, "backend", "api"), "api");
        console.log("   ➤ Subiendo PHP backend files...");
        await client.uploadFrom(path.join(__dirname, "backend", "setup.php"), "setup.php");
        console.log("   ➤ Subiendo fix_pois.php...");
        await client.uploadFrom(path.join(__dirname, "backend", "fix_pois.php"), "fix_pois.php");
        console.log("   ➤ Subiendo seed.php...");
        await client.uploadFrom(path.join(__dirname, "backend", "seed.php"), "seed.php");
        console.log("   ➤ Subiendo create_admin.php...");
        await client.uploadFrom(path.join(__dirname, "backend", "create_admin.php"), "create_admin.php");
        console.log("   ➤ Subiendo db.php...");
        await client.uploadFrom(path.join(__dirname, "backend", "db.php"), "db.php");
        
        console.log("   ➤ Eliminando panel admin antiguo (/admin) del servidor (ahora integrado en React)...");
        try {
            await client.remove("admin/index.php");
            await client.remove("admin/.htaccess");
            await client.removeDir("admin");
            console.log("     ✓ Carpeta /admin antigua eliminada.");
        } catch(e) {
            console.log("     (La carpeta /admin antigua no existía o ya fue eliminada)");
        }
        
        console.log("   ➤ Subiendo Frontend React (carpeta dist/)...");
        // Sincronizamos para no borrar /api que ya está arriba
        await client.uploadFromDir(path.join(__dirname, "dist"), ".");
        
        // Push commit to Github as well
        console.log("   ➤ Subiendo últimos cambios de código a GitHub...");
        try {
            execSync('git add . && git commit -m "chore: Local bulk build & deploy update" && git push origin master', { stdio: 'inherit' });
            console.log("✅  GitHub sincronizado correctamente.");
        } catch(e) {
            console.log("⚠️  Aviso: No había cambios nuevos en el código para subir a GitHub o falló el push.");
        }
        
        console.log("\n🚀 ¡DESPLIEGUE FINALIZADO CON ÉXITO! 🚀");
        console.log("👉 La App web principal y el Panel de Control están 100% actualizados en mycircuitlive.ct.ws");

    } catch(err) {
        console.error("❌ Error de FTP:", err);
    }
    client.close();
}

deployFullApp();
