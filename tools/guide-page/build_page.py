
import re, html, markdown
# Makes MIGRATION_GUIDE.html from the Markdown guide: same content, one section per chapter.
# Run in migration-kit/: python3 ../tools/guide-page/build_page.py   (needs: pip install markdown)
def to_html(text):
    h = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists'])
    return h.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>').replace('<li>[ ] ', '<li>')
text = open('docs/migration/MIGRATION_GUIDE.md').read()
intro = text[text.index('Version 1'):text.index('Contents:')]
nav = ref = ''
for part in re.split(r'^## ', text[text.index('## 1. '):], flags=re.M)[1:]:
    title, body = part.split('\n', 1)
    number = title.split('.')[0]
    body = re.sub(r'\n---\s*$', '', body.rstrip())
    nav += f'<a href="#s{number}">{html.escape(title)}</a>\n'
    ref += f'<section id="s{number}"><h2>{html.escape(title)}</h2>\n{to_html(body)}</section>\n'
page = open('../tools/guide-page/page.html').read()
open('MIGRATION_GUIDE.html', 'w').write(page.replace('@@NAV@@', nav).replace('@@INTRO@@', to_html(intro)).replace('@@REF@@', ref))
