const ftp = require("basic-ftp");

async function deleteAdminDir() {
    console.log("Conectando al servidor FTP de InfinityFree para borrar /admin...");
    const client = new ftp.Client();
    client.ftp.verbose = true;
    
    try {
        await client.access({
            host: "ftpupload.net",
            user: "if0_41247547",
            password: "oehnlcZSZlfjWQv",
            secure: false
        });
        
        await client.cd("htdocs");
        
        console.log("Intentando eliminar la carpeta /admin y todo su contenido...");
        try {
            await client.remove("admin/index.php");
        } catch(e) {}
        try {
            await client.remove("admin/.htaccess");
        } catch(e) {}
        // En caso de que queden otros archivos
        try {
            const list = await client.list("admin");
            for (const file of list) {
                if (file.type === 1) { // file
                    await client.remove(`admin/${file.name}`);
                }
            }
        } catch (e) {}

        try {
            await client.removeDir("admin");
            console.log("✅ Carpeta /admin eliminada exitosamente del servidor.");
        } catch(e) {
            console.log("La carpeta /admin no se pudo eliminar o ya no existe:", e.message);
        }
    } catch(err) {
        console.error("Error de FTP:", err);
    }
    client.close();
}

deleteAdminDir();
