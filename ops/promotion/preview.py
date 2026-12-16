"""Promotion routes for the existing guarded PIXOR preview."""
import base64,hmac,json,pathlib,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[2]
PUBLIC={'/'+p for p in json.loads((ROOT/'ops/promotion/public-files.json').read_text())}|{'/'}
CANDIDATE=ROOT/'dist/microsite'
if (CANDIDATE/'build-identity.json').is_file():
 identity=json.loads((CANDIDATE/'build-identity.json').read_text())
 if identity.get('schema')!='pixor-microsite-build-v1':raise RuntimeError('Unexpected microsite identity')
 PUBLIC={'/'+f['path'] for f in identity['artifacts']['files']}|{'/','/build-identity.json'}
 for name in PUBLIC-{'/'}:
  relative=pathlib.PurePosixPath(name[1:])
  if '..' in relative.parts or not (CANDIDATE/relative).resolve().is_relative_to(CANDIDATE.resolve()):raise RuntimeError('Unsafe public path')
else:CANDIDATE=None
def handler(Base):
 class PromotionPreview(Base):
  def route(self):
   path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
   # Reload the exact generated allowlist after a local rebuild, without restarting QA.
   public=PUBLIC
   if CANDIDATE:
    current=json.loads((CANDIDATE/'build-identity.json').read_text())
    if current.get('schema')!='pixor-microsite-build-v1':raise RuntimeError('Unexpected candidate identity')
    public={'/'+f['path'] for f in current['artifacts']['files']}|{'/','/build-identity.json'}
   if '..' in pathlib.PurePosixPath(path).parts or any(p.startswith('.') for p in path.split('/') if p):
    self.send_error(404);return False
   if path in public and CANDIDATE:
    self.path='/microsite/'+('index.html' if path=='/' else path[1:])
   elif path not in public:
    creds=json.loads((ROOT/'ops/promotion/.local/qa-auth.json').read_text())
    expected='Basic '+base64.b64encode((creds['username']+':'+creds['password']).encode()).decode()
    if not hmac.compare_digest(self.headers.get('Authorization',''),expected):
     self.send_response(401);self.send_header('WWW-Authenticate','Basic realm="Pixilation QA"');self.end_headers();return False
    if path in ['/full','/full/','/full/index.html']:self.path='/full/index.html'
    elif path.startswith('/full/'):
     rel=path[len('/full/'):];self.path='/'+rel if (ROOT/'dist'/rel).is_file() else '/full/index.html'
    elif not path.startswith(('/assets/','/data/','/media/')):
     self.send_error(404);return False
   return True
  def do_GET(self):
   if self.route():super().do_GET()
  def do_HEAD(self):
   if self.route():super().do_HEAD()
  def end_headers(self):
   self.send_header('X-Robots-Tag','noindex, nofollow')
   self.send_header('Cache-Control','private, no-store')
   self.send_header('X-Frame-Options','SAMEORIGIN')
   self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://thesubversiveartist.com https://media.pixilation.org; font-src 'self' data:; connect-src 'self'; media-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'")
   # Skip the base preview CSP: this microsite intentionally embeds its own player.
   super(Base,self).end_headers()
 return PromotionPreview

if __name__=='__main__':
 import sys
 sys.path.insert(0,'/Users/jaredgoldberg/Development/nas-qa/tsa/ops/nas-qa-01')
 import portfolio
 portfolio.Preview=handler(portfolio.Preview)
 portfolio.start('PIXOR')
