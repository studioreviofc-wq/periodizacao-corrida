"""Gera o HTML autônomo da LP para o widget HTML do Elementor.

Lê index.html, css/styles.css, js/config.js e js/main.js e escreve
elementor/periodizacao-elementor.html com tudo isolado dentro de #pnc, para não
afetar o tema (e o tema não afetar a página). Unidades rem viram px, porque
alguns temas mudam o tamanho da fonte do <html>.

Uso (na pasta periodizacao-corrida):  python elementor/gerar.py
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.dirname(os.path.abspath(__file__))
ID = 'pnc'
SCOPE = '#' + ID
PREFIX = ID + '-'


def read(name):
    with open(os.path.join(ROOT, name), encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')


# ------------------------------------------------------------------ CSS

def split_top(text, sep):
    """Divide por sep ignorando o que está dentro de parênteses e aspas."""
    parts, depth, quote, cur = [], 0, None, ''
    for ch in text:
        if quote:
            cur += ch
            if ch == quote:
                quote = None
            continue
        if ch in '"\'':
            quote = ch
        elif ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        elif ch == sep and depth == 0:
            parts.append(cur)
            cur = ''
            continue
        cur += ch
    parts.append(cur)
    return parts


def scope_selector(sel):
    sel = sel.strip()
    if sel in (':root', 'body', 'html'):
        return SCOPE
    if sel.startswith('html:not(.js)'):
        return SCOPE + ':not(.js)' + sel[len('html:not(.js)'):]
    if sel.startswith('.js '):
        return SCOPE + '.js ' + sel[4:]
    if sel.startswith('body'):
        return SCOPE + sel[4:]
    if sel.startswith('*'):
        return f'{SCOPE}, {SCOPE} {sel}' if sel == '*' else f'{SCOPE}{sel[1:]}, {SCOPE} {sel}'
    return f'{SCOPE} {sel}'


def parse_blocks(css):
    """Devolve [(prelude, body)] do nível atual."""
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j == -1:
            break
        prelude = css[i:j].strip()
        depth, k, quote = 1, j + 1, None
        while k < n and depth:
            ch = css[k]
            if quote:
                if ch == quote:
                    quote = None
            elif ch in '"\'':
                quote = ch
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
            k += 1
        out.append((prelude, css[j + 1:k - 1]))
        i = k
    return out


def scope_css(css, keyframes):
    res = []
    for prelude, body in parse_blocks(css):
        if prelude.startswith('@keyframes'):
            name = prelude.split()[1]
            res.append(f'@keyframes {keyframes[name]} {{{body}}}')
        elif prelude.startswith('@property'):
            res.append(f'{prelude} {{{body}}}')
        elif prelude.startswith('@media') or prelude.startswith('@supports'):
            res.append(f'{prelude} {{\n{scope_css(body, keyframes)}\n}}')
        elif prelude == 'html':
            # rolagem suave nos links internos; o resto do bloco html vai para #pnc
            res.append('html {scroll-behavior:smooth}')
            res.append(f'{SCOPE} {{{body}}}')
        else:
            sels = ', '.join(scope_selector(s) for s in split_top(prelude, ','))
            res.append(f'{sels} {{{body}}}')
    return '\n'.join(res)


def rem_to_px(css):
    def repl(m):
        v = float(m.group(1)) * 16
        return (f'{v:.2f}'.rstrip('0').rstrip('.')) + 'px'
    return re.sub(r'(?<![\w.-])(\d*\.?\d+)rem\b', repl, css)


def build_css(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    css = rem_to_px(css)
    names = sorted(set(re.findall(r'@keyframes\s+([\w-]+)', css)))
    keyframes = {n: PREFIX + n for n in names}

    def rename(m):
        value = m.group(2)
        for n in sorted(names, key=len, reverse=True):
            value = re.sub(rf'(?<![\w-]){re.escape(n)}(?![\w-])', keyframes[n], value)
        return m.group(1) + value
    css = re.sub(r'(animation(?:-name)?\s*:)([^;}]*)', rename, css)
    reset = (
        # desfaz estilos do tema nos elementos da página; as regras abaixo (mais específicas) redefinem tudo
        f'{SCOPE} :where(div, span, section, article, header, footer, main, nav, aside, figure, figcaption, '
        'h1, h2, h3, h4, h5, h6, p, a, ul, ol, li, blockquote, cite, mark, strong, b, em, i, s, small, '
        'button, details, summary, label, input, picture, table, thead, tbody, tr, th, td) { all: revert; }\n'
        f'{SCOPE} img {{ border: 0; border-radius: 0; box-shadow: none; opacity: 1; padding: 0; margin: 0; max-width: none; }}\n'
        f'{SCOPE} svg {{ max-width: none; }}\n'
        f'{SCOPE} {{ position: relative; isolation: isolate; text-align: start; line-height: normal; }}\n'
    )
    return reset + scope_css(css, keyframes)


# ------------------------------------------------------------------ JS

def build_js(config, main):
    js = main
    js = js.replace('document.documentElement', 'root')
    js = re.sub(r"document\.getElementById\(", "byId(", js)
    js = re.sub(r'\bdocument\.querySelector(All)?\(', r'root.querySelector\1(', js)
    assert 'documentElement' not in js and 'getElementById' not in js
    unclip = (
        # Temas e contêineres do Elementor costumam ter overflow:hidden, que desliga o position:sticky da barra.
        "  var unclip = function () { for (var el = root.parentElement; el; el = el.parentElement) {\n"
        "    var c = getComputedStyle(el);\n"
        "    if (c.overflowX === 'hidden') el.style.setProperty('overflow-x', 'clip', 'important');\n"
        "    if (c.overflowY === 'hidden') el.style.setProperty('overflow-y', 'clip', 'important');\n"
        "  } };\n"
        "  unclip(); addEventListener('load', unclip);\n"
    )
    return (config.strip() + "\n\n(function(){\n"
            f"  var root = document.getElementById('{ID}');\n  if (!root) return;\n"
            "  var byId = function (id) { return root.querySelector('#' + id); };\n"
            + unclip + js + "\n})();")


# ------------------------------------------------------------------ HTML

def main():
    html = read('index.html')
    body = html[html.index('<body>') + 6:html.index('<script src="js/config.js')].strip()
    fonts = '\n'.join(re.findall(r'<link rel="preconnect"[^>]*>|<link href="https://fonts[^>]*>', html))
    preload = '\n'.join(re.findall(r'<link rel="preload"[^>]*>', html))
    css = build_css(read('css/styles.css'))
    js = build_js(read('js/config.js'), read('js/main.js'))
    assert 'img/' not in body and '../img/' not in css, 'imagem local sobrando'
    page = (
        '<!-- Imersão Periodização Nutricional na Corrida. Gerado por elementor/gerar.py a partir de index.html, '
        'css/styles.css e js/. Edite lá e rode o script de novo. -->\n'
        f'{fonts}\n{preload}\n'
        f'<style>\n{css}\n</style>\n\n'
        f'<div id="{ID}" class="js">\n{body}\n</div>\n\n'
        f'<script>\n{js}\n</script>\n'
    )
    dst = os.path.join(OUT, 'periodizacao-elementor.html')
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print(f'periodizacao-elementor.html: {len(page.encode()) // 1024} KB')


if __name__ == '__main__':
    main()
