# Informe de Prototipatge – Repte Circuit de Barcelona-Catalunya: MyCircuit Live

**MyCircuit Live** és un mòdul interactiu dissenyat per integrar-se dins l'aplicació oficial del Circuit de Barcelona-Catalunya. Aquest repositori conté el prototip d'alta fidelitat i l'arquitectura del panell d'administració desenvolupats per resoldre l'orientació i gestió de fluxos durant els grans esdeveniments.

---

## 1. Resum executiu
En aquesta fase hem passat de les idees al disseny real: presentem el prototip de **MyCircuit Live**. No hem volgut crear una aplicació des de zero que ningú es descarregaria, sinó una funcionalitat extra per a l'app que el Circuit ja té. L'objectiu és que la tecnologia ajudi de veritat a les persones, resolent els seus problemes de mobilitat d'una forma visual i senzilla.

El nostre prototip es basa en tres solucions clau: navegació amb Realitat Augmentada, rutes interactives dins del Circuit i el sistema "Back to car". Amb MyCircuit Live, demostrem que, amb una bona base i sensors intel·ligents, moure's pel Circuit pot ser tan fàcil com seguir unes fletxes al mòbil.

## 2. Context del repte
El Circuit de Barcelona-Catalunya és un lloc increïble, però quan hi ha milers de persones, moure's pot ser un caos. Hem detectat que la gent es posa nerviosa per tres motius clau: no sap on ha aparcat, no sap trobar el seu seient i pateix cues interminables.

El repte és transformar el Circuit en un espai intel·ligent dins el mòbil: un assistent que t'avisi de quins camins estan lliures o on és el teu cotxe.

## 3. Solució proposada
La nostra proposta es centra en l'ús de tecnologia accessible sense complicar la infraestructura actual. Hem dissenyat un ecosistema basat en una IA Predictiva que connecta el fan amb l'organització en temps real. Aquesta decisió de "fricció zero" (integrar-se a l'app existent) assegura una taxa d'adopció gairebé immediata.

### 3.1. Característiques principals i funcionament

**L’App per als consumidors:**
- **Navegació AR:** Fletxes 3D sobre el terreny real a través de la càmera.
- **Assistent IA:** Ajuda amb navegació per xat o per veu, ideal per a persones amb discapacitats.
- **Rutes d'Accessibilitat Dinàmica:** Filtra camins sense escales ni barreres.
- **Botó SOS Geolocalitzat:** Envia la ubicació exacta a la central de seguretat immediatament.

**El Panell de Control de l’Staff:**
- **Mapes de Calor:** Visualització en viu dels fluxos de gent (mitjançant dades anònimes de posició).
- **Gestió de POIs i Alertes:** Gestió dinàmica de punts d'interès i enviament de notificacions massives.
- **Centre de Resposta SOS:** Pantalla crítica per rebre alertes mèdiques amb coordenades GPS en temps real.

### 3.2. Viabilitat i Diferenciació
El mòdul presenta una alta viabilitat econòmica en aprofitar el backend existent del Circuit (login, pagaments, entrades). Planteja un pragmatisme tecnològic: millorar un producte digital vist i usat en comptes d'obligar als fans a descarregar plataformes noves.

---

## 4. Procés de disseny i iteració
Hem seguit una metodologia àgil:
1. **Wireframe:** Esquematització ràpida per evitar confusions abans d'aplicar disseny.
2. **Disseny (Figma):** Auditoria de la UI actual de l'app de tickets del Circuit. Extracció de paleta de colors (mode fosc + accents vermells corporatius) i tipografia per construir wireframes de gran llegibilitat extrema sota el sol.
3. **Desenvolupament i Arquitectura:** Programació sota el concepte de Micro-frontend per ser injectat a l'app actual via API. Validació de l'ús de dades GPS i estalvi de bateria (execució "On-Demand" només quan l'usuari interacciona).

---

## 5. Prototip Final i Arquitectura de Codi
Aquest repositori plasma l'etapa final del repte, contenint l'arquitectura completa desarrollada com a Prova de Concepte (PoC):

### Frontend (React App - El Mòdul de l'Usuari)
- **LiveMap.jsx:** Motor cartogràfic sobre `maplibre-gl` amb rutes OSRM.
- Interfície recreada amb precisió Pixel-Perfect basant-se en l'App nativa.

### Backend (Staff Dashboard - PHP/MySQL)
- **admin/index.php:** El tauler de control horitzontal pràctic, dissenyat net i funcional perquè l'Staff prengui decisions en segons (CRUD de marcadors, vista SOS).
- **api/pois.php & sos.php:** Els triggers que generen la comunicació instantània entre el mòbil del fan i la pantalla de seguretat.

---

## 6. Enllaços al Prototip de Producció

L'aplicació ha estat desplegada i es pot provar actualment des de qualsevol dispositiu:

* 📱 **Web PROTOTIP FINAL (App Usuaris):** [http://mycircuitlive.ct.ws](http://mycircuitlive.ct.ws)
* 🛡️ **Web Admin Mode (Tauler Staff):** [http://mycircuitlive.ct.ws/admin](http://mycircuitlive.ct.ws/admin) *(User: admin | Pass: admin123)*

**Recursos de Disseny:**
* 📐 **Prototip FIGMA:** *(Afegir enllaç aquí)*
* ⚙️ **Prototip Admin Mode FIGMA:** *(Afegir enllaç aquí)*

*(Nota: Aquest repositori conté propietat intel·lectual i infraestructura prototipada exclusivament per al Circuit de Barcelona-Catalunya).*
