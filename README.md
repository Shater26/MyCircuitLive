# CircuitLive V2 - Core Architecture

Este repositorio contiene el código fuente de **CircuitLive**, la nueva funcionalidad interactiva "Live" integrada en la aplicación oficial del **Circuit de Barcelona-Catalunya**. 

Este sistema ha sido desarrollado internamente para proporcionar a los asistentes una experiencia inmersiva en tiempo real durante los eventos, ofreciendo navegación peatonal por el recinto, información de puntos de interés y un canal directo de emergencias (SOS).

---

## 🏗️ Arquitectura del Sistema

La solución está dividida en dos componentes estandarizados que se comunican de forma bidireccional y en tiempo real.

### 1. Sistema Dinámico Frontend (React App)
El módulo principal que consumen los usuarios interactuando desde la capa "Live".
- **Motor de Mapas (LiveMap.jsx):** Sistema cartográfico 3D de alto rendimiento sobre `maplibre-gl`. Maneja el renderizado posicional estricto de todas las instalaciones (Tribunas, WC, Parkings, Accesos).
- **Rutas Peatonales OSRM:** Algoritmo integrado que calcula rutas a pie dentro de los límites físicos del trazado para guiar a los espectadores entre diferentes áreas de interés.
- **Canal de Emergencias SOS:** Interfaz de pánico de despliegue rápido que permite notificar alteraciones o emergencias médicas directamente al Centro de Mando del Circuit.

### 2. Infraestructura Backend & Centro de Mando (PHP/MySQL)
El sistema que orquesta y suministra los datos en vivo a los miles de clientes conectados que están sobre el terreno.
- **RESTful API (`/api`):** Endpoints ultraligeros que emiten el estado en tiempo real del parque. La API de Puntos de Interés (`pois.php`) informa sobre puertas cerradas o zonas abiertas al instante, mientras que el endpoint de seguridad (`sos.php`) canaliza de forma segura las señales de pánico hacia la Base de Datos.
- **Panel de Control Operacional (`/admin`):** Dashboard de misión crítica desde el cual el personal operativo del circuito puede gestionar masivamente qué puntos están accesibles o responder de inmediato a una emergencia (clasificando, localizando y dando por resueltas las alertas enviadas por los fans).

---

## 🔒 Privacidad y Licencia
**Propiedad Exclusiva.** Este repositorio contiene infraestructura y código fuente crítico del entorno de producción. Su uso, despliegue, ingeniería inversa o reproducción está estrictamente restringido a operaciones internas autorizadas por el Circuit de Barcelona-Catalunya.
