"""Promotion routes for the existing guarded PIXOR preview."""
import base64,hmac,json,pathlib,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[2]
PUBLIC={'/'+p for p in json.loads((ROOT/'ops/promotion/public-files.json').read_text())}|{'/','/opening/bootstrap.js','/opening/index.js','/opening/sequence.json'}
def handler(Base):
 class PromotionPreview(Base):
  def route(self):
   path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
   if '..' in pathlib.PurePosixPath(path).parts or any(p.startswith('.') for p in path.split('/') if p):
    self.send_error(404);return False
   if path not in PUBLIC:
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
