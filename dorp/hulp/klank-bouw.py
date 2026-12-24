'''Maakt dorpsklank.html (luisterproef) uit dorpsproef.html van de tak 0ytu8o. Draaien vanuit de bovenste map; daarna node dorp/klank-publiceer.mjs <uitmap> en kern/geluid erbij kopiëren.'''
import re
s=open('dorpsproef.html').read()
s=re.sub(r'<title>.*?</title>','<title>Dorp met geluid</title>',s)
s=re.sub(r'(<meta name="claude:search" content=").*?(">)',r'\1Luisterproef van een bergdorp in 3D: je hoort wat de bewoners doen op het ogenblik dat je het ziet, dichtbij elk geluid apart, van ver enkel wat draagt, zoals de klok, de smid en een hond. Met jaar 1 tot 30, seizoen, uur van de dag en vaste kijkpunten.\2',s,flags=re.S)
s=s.replace('<div id="rij">','''<div class="rij2"><button id="klank" aria-pressed="false">Geluid aan</button><span class="groep" role="group" aria-label="Uur van de dag"><button data-m="gloren" aria-pressed="false">Gloren</button><button data-m="ochtend" aria-pressed="true">Ochtend</button><button data-m="middag" aria-pressed="false">Middag</button><button data-m="avond" aria-pressed="false">Avond</button></span><span class="groep" role="group" aria-label="Kijk naar"><button data-p="plein">Plein</button><button data-p="bron">Bron</button><button data-p="dorp">Dorp</button><button data-p="ver">Van ver</button></span><p id="hoor" role="status"></p></div>
  <div id="rij">''')
s=s.replace('</head>','<style>/* niet volledig dekkend: anders laat de testbrowser bovenaan een strook beeld weg */#balk{opacity:.999}.rij2{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:8px}.groep{display:flex;gap:6px}#klank{min-width:104px}#hoor{color:var(--zacht);flex:1 1 200px;min-height:23px}@media(max-width:700px){.rij2{gap:6px}.groep{width:100%}.groep button{flex:1;padding:6px 4px}#klank{flex:none}#hoor{flex:1 1 0;font-size:15px;order:0}#klank{order:-2}#hoor{order:-1}#nieuw{display:none}}</style></head>')
s=s.replace("await import('./dorp/js/pagina.js')","await import('./dorp/js/klankpagina.js')")
open('dorpsklank.html','w').write(s)
