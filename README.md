# MyCircuit Live - Repte MTPropolis FP Lab

Este repositorio contiene el código fuente de **MyCircuit Live**, un módulo interactivo desarrollado como propuesta de solución para el reto planteado por el **Circuit de Barcelona-Catalunya** dentro del marco del **MTPropolis FP Lab**.

## 🏎️ El Reto: Movilidad y Desorientación en Grandes Eventos
El Circuit de Barcelona-Catalunya acoge a cientos de miles de aficionados durante los fines de semana de Gran Premio. En estos picos de máxima afluencia, la movilidad interna se convierte en un desafío: los asistentes a menudo se desorientan al buscar su asiento, olvidan dónde han aparcado el coche o se encuentran con cuellos de botella y colas interminables en los servicios.

El reto consistía en transformar el recinto en un entorno inteligente, facilitando la fluidez de los espectadores sin requerir grandes inversiones en obras civiles ni obligar a los usuarios a descargar aplicaciones de terceros desconocidas.

## 💡 Nuestra Solución: Fricción Cero y Navegación Inteligente
En lugar de crear una aplicación independiente desde cero, concebimos **MyCircuit Live** como un módulo *plug-and-play* diseñado para integrarse nativamente dentro de la **App Oficial del Circuit** ya existente. De esta forma, garantizamos una adopción inmediata al ubicar nuestra solución en la plataforma que los fans ya utilizan para gestionar sus entradas.

La solución se apoya en una arquitectura de dos vías que conecta al fan con la organización en tiempo real:

### 1. La Experiencia del Fan (Frontend en React)
Una interfaz accesible, fluida y diseñada con alto contraste para su uso bajo la luz del sol:
- **Navegación Interactiva (Live Map):** Un motor cartográfico 3D que sitúa al usuario en el mapa y le permite interactuar con los Puntos de Interés (Tribunas, WC, Food Trucks, Parkings).
- **Rutas Peatonales Accesibles:** Algoritmos de <i>routing</i> interno que guían al usuario paso a paso desde su ubicación hasta su destino, con opciones de rutas sin barreras arquitectónicas para personas con movilidad reducida.
- **Botón SOS Geolocalizado:** Durante una emergencia médica o altercado, el usuario puede enviar una señal de socorro con un solo toque que transmite sus coordenadas GPS exactas directamente a seguridad.

### 2. El Centro de Mando Operacional (Backend PHP/MySQL)
Un panel de control web ultraligero diseñado para que el *Staff* del circuito gestione el evento en vivo:
- **Smart POI Management:** El personal puede abrir, cerrar o reubicar marcadores (ej. una puerta de acceso) y el mapa de los miles de usuarios se actualizará en tiempo real sin necesidad de recargar la app.
- **Centro de Respuesta SOS:** Las peticiones de emergencia de los usuarios aparecen como alertas rojas geolocalizadas, permitiendo enviar asistencia médica al milímetro exacto de la grada en un tiempo récord.

---

> Un proyecto que demuestra cómo aprovechar la infraestructura móvil existente para elevar la experiencia del aficionado al nivel de la Fórmula 1.
