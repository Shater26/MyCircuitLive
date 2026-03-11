const fs = require('fs');

const raw_data = `
1	Moreneta P1	Planta 1	1	1	1		3	2					
1	Moreneta P2	Planta 2	1	2	1		1	1					
2	Lavabos paddock Torre E	Planta Baixa								1	1		
2	Lavabos paddock Torre E	Planta 1								1	1		
2	Lavabos paddock Torre E	Planta 2											
3	Lavabos paddock Torre D	Planta Baixa	3	2	3		3	3					
3	Lavabos paddock Torre D	Planta 1	3	3	3		3	2					
3	Lavabos paddock Torre D	Planta 2	3	3	3		3	2					
4	Lavabos paddock Torre C	Planta Baixa	3	2	3		3	3					
4	Lavabos paddock Torre C	Planta 1	3	3	3		3	2					
4	Lavabos paddock Torre C	Planta 2	3	3	3		3	2					
5	Lavabos paddock Torre B	Planta Baixa	3	2	3		3	3					
5	Lavabos paddock Torre B	Planta 1	3	3	3		3	2					
5	Lavabos paddock Torre B	Planta 2	3	3	3		3	2					
6	Lavabos paddock Torre A	Planta Baixa	3	2	3		3	3					
6	Lavabos paddock Torre A	Planta 1	3	3	3		3	2					
6	Lavabos paddock Torre A	Planta 2	3	3	3		3	2					
7	Torre control	Planta S.	1		1								
7	Torre control	Planta Baixa	3		3					1	1		
7	Torre control	Planta 1	2		1		2	1					
7	Torre control	Planta 2	4	1	3		4	3		1	1		
7	Torre control	Planta 3	4		3		2	1					
7	Torre control	Planta 4	3		3		2	2					
8	Pisos box	Planta 1	2	3	2		3	3		1	1		
9	Centre mèdic		4		3	1	1	1	1				
10	Serveis centrals paddock		12	18	10	12	12	10	6	2	2	2	
11	Zona Bosc		7	28	16		17	8		2	2		6
12	Tribuna principal	Planta Baixa	7	15	7		7	7					
13	Tribuna principal	Planta Baixa	7	15	7		7	7					
14	Tribuna principal	Planta Baixa	7	15	7		7	7					
15	Tribuna principal	Planta Baixa	7	15	7		7	7					
16	Tribuna principal	Planta Baixa	7	15	7		7	7					
17	Tribuna principal	Planta Baixa	7	7	7		7	7		1	1		
18	Tribuna principal	planta 2								1	1		
19	Tribuna principal	planta 2								2	2		
20	Tribuna principal	planta 2								1	1		
21	Tribuna principal	planta 3	1	2	1		2	1					
22	Tribuna principal	planta 3	1	2	1		2	1					
23	Tribuna principal	planta 3	1	2	1		2	1					
24	Lavabos socis Tribuna J		6	28	16		16	8		2	2		6
25	Lavabos tribuna J		8	19	6		8	5					
26	Lavabos tribuna J		5	15	3		8	5		1	1		
27	Lavabos tribuna K		5	15	3		8	5		1	1		
28	Lavabos tribuna K		8	19	6		8	5					
29	Lavabos tribuna E (A)		2	15	2		3	1					
30	Lavabos tribuna E (B)		3	15	2		2	2					
31	Lavabos tribuna F(A)		2	15	2		3	2					
32	Lavabos tribuna F(B)		3	15	2		2	2					
33	Lavabo pasarel.la Torre F		5	5	5		5	5					
34	Lavabo públic edifici socis		6	24	8		14	12					
35	Lavabo públic pelouse ext.		3	25	4		12	5			2	2	3
36	Lavabo públic Pelouse int.		5	32	5		18	5			1	1	3
37	Lavabo públic escol Racc		4	32	5		17	16			2	2	3
38	Lavabo accés 1		14	79	21		36	15		5	5		
39	Lavabo accés oest		1	1	1		1	1					
40	Taquilles accés 5		1		1								
41	Lavabos accés 2 tribuna H		6	28	16		16	8		2	2		5
42	Cavallerisses		2		2	2							
43	modul lavabos de zona cavallerisse		4	6	15	5	3	3					
44	Lavabos tribuna B		5	12	4		8	5		1	1		
45	Lavabos tribuna B		13	31	9		8	5		1	1		
46	Lavabos tipus B i C tribuna C		8	19	6		8	5					
47	Lavabos tribuna C		5	12	4					1	1		
48	Lavabos centre acreditacions		2		2	2				1			
49	Lavabos tribuna N		6	28	16		16	8		2	2		6
50	Tribuna N		5	9	6		8	5					
51	Tribuna N		5	9	6		8	5					
52	Moreneta 2		1	1	1		2	1		1	1		
53	Botiga		2	3	3		4	3		1	1		
54	Lavabos cabina control		2		1								
55	Lavabos cabina control		2		1								
56	Lavabos cabina control		2		1								
57	Edifici serveis	Planta Sot.	2		3	2	2	3	2	1	1	1	
57	Edifici serveis	Planta B.	1		1								
58	Lavabos porta 3		1		1								
59	Labavos porta 4		1		1								
60	Lavabos Porta 6		1		1		1	1					
61	Lavabo Box 50		1		1	1							
62	Lavabos Sot. torre F		1		1	1	1	1	1				
63	Lavabos Sala Grand Prix						7	6		1	1		
64	Lavabos Sala GMI		9	6	4					1	1		
65	Lavabos Sala Montjuïc						9	6		1	1		
66	Lavabos Sala Campions		6	3	4					1	1		
67	Lavabos IN-1 Fusta		3	1	1		2	1		1	1		
68	Lavabos Edifici Panorama-Whynot	Planta Baixa	6		2		6	2		2	2		
69	Lavabos Pit Lane Lounge 	Planta Baixa	2		2					2	2		
69	Lavabos Pit Lane Lounge 	Planta 1	7		6		7	6		2	2		
69	Lavabos Pit Lane Lounge 	Planta 2	7		6		7	6		2	2		
70	Neteja i Punt Verd Ed. Box		1		2								
71	Neteja Edifici Socis				1								
`;

const lines = raw_data.trim().split("\\n");
const wcs = {};

for (const line of lines) {
    const parts = line.split("\\t");
    if (!parts[0] || isNaN(parseInt(parts[0]))) continue;
    const num = parseInt(parts[0]);
    const name = parts[1].trim();
    
    if (!wcs[num]) {
        wcs[num] = { name: name, floors: new Set() };
    }
    
    const floorMatch = line.match(/Planta \\w+/);
    if (floorMatch) {
        wcs[num].floors.add(floorMatch[0]);
    }
}

const locations = {
    1:  [41.5710, 2.2619], // Moreneta P1/P2
    2:  [41.5700, 2.2599], // Paddock E
    3:  [41.5700, 2.2597], // Paddock D
    4:  [41.5700, 2.2595], // Paddock C
    5:  [41.5700, 2.2593], // Paddock B
    6:  [41.5700, 2.2591], // Paddock A
    7:  [41.5695, 2.2600], // Torre control
    8:  [41.5698, 2.2595], // Pisos box
    9:  [41.5698, 2.2575], // Centre medic (matches med_1)
    10: [41.5692, 2.2605], // Serveis centrals paddock
    11: [41.5732, 2.2610], // Zona bosc
    12: [41.5699, 2.2582], // Tribuna principal WCs...
    13: [41.5699, 2.2584],
    14: [41.5699, 2.2586],
    15: [41.5699, 2.2588],
    16: [41.5699, 2.2590],
    17: [41.5699, 2.2592],
    18: [41.5699, 2.2594],
    19: [41.5699, 2.2596],
    20: [41.5699, 2.2598],
    21: [41.5699, 2.2600],
    22: [41.5699, 2.2602],
    23: [41.5699, 2.2604],
    24: [41.5706, 2.2566], // Tribuna J WCs
    25: [41.5707, 2.2567],
    26: [41.5708, 2.2568],
    27: [41.5711, 2.2555], // Tribuna K
    28: [41.5713, 2.2556],
    29: [41.5724, 2.2610], // Tribuna E
    30: [41.5726, 2.2612],
    31: [41.5719, 2.2629], // Tribuna F
    32: [41.5721, 2.2631],
    33: [41.5705, 2.2625], // Pasarel.la
    34: [41.5690, 2.2550], // Edifici socis
    35: [41.5675, 2.2660], // Pelouse ext
    36: [41.5680, 2.2630], // Pelouse int
    37: [41.5690, 2.2650], // Escol Racc
    38: [41.5732, 2.2555], # Acces 1
    39: [41.5740, 2.2550], // Acces oest // wait, # is comment in python, in js //
    40: [41.5720, 2.2530], // Taquilles acces 5
    41: [41.5743, 2.2640], // Acces 2 trib H
    42: [41.5660, 2.2600], // Cavallerisses
    43: [41.5661, 2.2602], // Modul cavallerisses
    44: [41.5722, 2.2560], // Tribuna B
    45: [41.5723, 2.2562],
    46: [41.5728, 2.2580], // Tribuna C
    47: [41.5729, 2.2582],
    48: [41.5650, 2.2520], // Centre acreditacions
    49: [41.5668, 2.2593], // Tribuna N
    50: [41.5670, 2.2595],
    51: [41.5672, 2.2597],
    52: [41.5712, 2.2621], // Moreneta 2
    53: [41.5695, 2.2570], // Botiga
    54: [41.5695, 2.2580], // Cabina control
    55: [41.5695, 2.2582],
    56: [41.5695, 2.2584],
    57: [41.5700, 2.2605], // Edifici serveis
    58: [41.5698, 2.2580], // Porta 3
    59: [41.5715, 2.2545], // Porta 4
    60: [41.5653, 2.2513], // Porta 6
    61: [41.5698, 2.2590], // Box 50
    62: [41.5702, 2.2600], // Sot torre F
    63: [41.5704, 2.2602], // Sala grand prix
    64: [41.5706, 2.2604], // Sala GMI
    65: [41.5708, 2.2606], // Sala Montjuic
    66: [41.5710, 2.2608], // Sala campions
    67: [41.5695, 2.2560], // IN-1 Fusta
    68: [41.5730, 2.2570], // Edifici panorama
    69: [41.5700, 2.2598], // Pit lane lounge
    70: [41.5699, 2.2595], // Neteja box
    71: [41.5691, 2.2551], // Neteja socis
};

let js_out = "";

for (const [num, data] of Object.entries(wcs)) {
    const lat = locations[num] ? locations[num][0] : 41.57;
    const lng = locations[num] ? locations[num][1] : 2.26;
    
    let fullName = data.name;
    if (data.floors.size > 0) {
        fullName += \` (\${Array.from(data.floors).join(', ')})\`;
    }
    
    js_out += \`    { id: 'wc_ext_\${num}', name: 'Aseo \${num}', fullName: '\${fullName}', cat: 'servei', lat: \${lat}, lng: \${lng}, emoji: '🚻', color: '#6b7280', time: 5, distance: 200, status: 'open' },\\n\`;
}

fs.writeFileSync('C:/Users/Fernando/Desktop/web/src/data/wcs_gen.js', js_out);
console.log("Done");
