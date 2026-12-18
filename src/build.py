"""Gera ../index.html a partir de index.tpl.html (ícones Lucide inline + FAQ).
Uso: python src/build.py   (rodar na pasta periodizacao-corrida)"""
import time, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = '<svg class="lc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
I = {
    'ARR': S + '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    'CHK': S + '<path d="M20 6 9 17l-5-5"/></svg>',
    'X': S + '<path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    'CAL': S + '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>',
    'CLK': S + '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    'RAD': S + '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    'FILE': S + '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/></svg>',
    'LOCK': S + '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    'FLAG': S + '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>',
    'PLUS': S + '<path d="M5 12h14"/><path class="lc-v" d="M12 5v14"/></svg>',
    'CALC': S + '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>',
    'FOOT': S + '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/></svg>',
    'ROT': S + '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    'MSG': S + '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
    'DOT': '<svg class="lc lc-dot" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10"/></svg>',
}

PENDENTE = None  # resposta não extraída do artifact
FAQ = [
    ('Quando vai acontecer?', 'No sábado, 30/01, das 9h às 12h, ao vivo e online.'),
    ('A imersão vai ficar gravada?', 'Não. É um encontro 100% ao vivo. A sua presença é essencial para você calcular junto comigo e tirar as suas dúvidas.'),
    ('Preciso já atender corredores?', 'Não. A imersão parte da primeira consulta e serve para quem quer começar a atender esse público.'),
    ('Como recebo o acesso?', 'Assim que garante o ingresso, você recebe a confirmação por e-mail e no WhatsApp, com o acesso ao grupo oficial da imersão. É por lá que chegam os avisos e, no dia, o link da transmissão ao vivo.'),
]

def faq_html():
    out = []
    for n, (q, a) in enumerate(FAQ, 1):
        body = ('<p>%s</p>' % a) if a else '<p class="acc__pending">[Resposta pendente: enviar o texto desta resposta]</p>'
        out.append(
            '      <div class="acc__i">\n'
            '        <h3><button class="acc__q" aria-expanded="false" aria-controls="faq%d" id="faq%db">%s<span class="acc__ic" aria-hidden="true">%s</span></button></h3>\n'
            '        <div class="acc__a" id="faq%d" role="region" aria-labelledby="faq%db"><div>%s</div></div>\n'
            '      </div>' % (n, n, q, I['PLUS'], n, n, body))
    return '\n'.join(out)

tpl = (ROOT / 'src' / 'index.tpl.html').read_text(encoding='utf-8')
tpl = tpl.replace('{FAQ}', faq_html()).replace('{V}', time.strftime('%Y%m%d%H%M'))
for k, v in I.items():
    tpl = tpl.replace('{%s}' % k, v)
assert '{' not in ''.join(l for l in tpl.splitlines() if '{' in l and '}' in l and 'classList' not in l), 'marcador sem troca'
(ROOT / 'index.html').write_text(tpl, encoding='utf-8')
print('index.html gerado')
