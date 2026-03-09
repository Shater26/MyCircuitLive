# CircuitLive V2 - Full Stack App

CircuitLive es una Web App (PWA) interactiva en tiempo real diseñada como rediseño de la App Oficial del Circuit de Barcelona-Catalunya. Esta aplicación combina una interfaz *pixel-perfect* desarrollada en **React** con un **Panel de Control y API backend** ligeros en **PHP y MySQL**.

## 🏗️ Arquitectura del Proyecto

El proyecto está dividido en dos partes principales, pensadas para desplegarse fácilmente en cualquier hosting compartido (ej. InfinityFree):

### 1. Frontend: React + MapLibre GL JS
La carpeta principal del proyecto contiene la aplicación web reactiva.
- **`src/LiveMap.jsx`:** El corazón de la app. Un mapa 3D interactivo utilizando `react-map-gl/maplibre` vectorial. Permite visualizar la pista, puntos de interés (POIs), tribunas, baños, etc., y calcula rutas peatonales en el interior del recinto mediante la API pública de **OSRM**.
- **Diseño a medida:** Componentes de interfaz recreados basándose completamente en la app original (Pestañas móviles, iconos SVG personalizados y modo Noche/Día).
- **Integración Backend:** El frontend consume dinámicamente el listado de marcadores desde la API remota (`/api/pois.php`), por lo que los globos de mapa aparecen, desaparecen o cambian de estado en tiempo real.

### 2. Backend: PHP + MySQL (Carpeta `backend/`)
Un sistema minimalista, sin frameworks pesados, para máxima compatibilidad y velocidad:
- **`backend/admin/index.php`:** Un panel de administración visual protegido por contraseña (`admin` / `admin123`). Permite listar, editar, crear y borrar Puntos de Interés (POIs) con sus respectivas coordenadas, emojis y categorías. También gestiona alertas SOS enviadas por los usuarios.
- **`backend/api/pois.php`:** Endpoint REST (GET, POST, DELETE) que sirve como puente entre la Base de Datos MySQL y el Mapa de React.
- **`backend/api/sos.php`:** Endpoint REST (GET, POST, PUT) que recibe pulsaciones de pánico/SOS desde la app móvil.
- **Scripts de Configuración:** `db.php` (Conexión PDO), `setup.php` (Crea las tablas) y `seed.php` (Volcado inicial masivo de puntos del Circuit).

## 🚀 Despliegue en Producción

La estructura ha sido diseñada pensando en un entorno Apache estándar (`htdocs` o `public_html`):

1. **La Base de Datos:**
   Sube `db.php`, `setup.php` y `seed.php` a la raíz de tu servidor. Configura las credenciales en `db.php` y luego ejecuta `misitio.com/setup.php` desde tu navegador.
2. **El Panel Admin & API:**
   Sube la carpeta `/backend/admin/` y `/backend/api/` intactas a la raíz de tu servidor. (Asegúrate de no borrar su `.htaccess` interno que evita colisiones con React).
3. **La App Web Principal:**
   Ejecuta `npm run build` en esta carpeta local de React. El comando generará una carpeta `dist/`. Sube el contenido íntegro de `dist/` a la raíz de tu servidor (incluyendo el archivo `.htaccess` que redirige el tráfico principal a `index.html`).

## 🛠️ Tecnologías Utilizadas

- **Frontend:** React, Vite, TailwindCSS, MapLibre GL JS, Lucide-React.
- **Backend:** PHP 7/8 nativo, PDO MySQL.
- **Routing y Servidor:** `.htaccess` (Apache Rewrite Rules), FTP Deployment scripts.
- **Servicios Externos:** OSRM (Open Source Routing Machine) para calcular distancias a pie dentro de las instalaciones.

---

> Un proyecto desarrollado al 100% como réplica exacta con panel de control dinámico.
