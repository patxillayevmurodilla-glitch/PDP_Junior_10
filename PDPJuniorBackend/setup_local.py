"""Create a development-only .env without replacing an existing file."""
from pathlib import Path
from secrets import token_urlsafe

base = Path(__file__).resolve().parent
path = base / '.env'
if path.exists():
    print('Existing .env preserved.')
else:
    content = (base / '.env.local.example').read_text(encoding='utf-8')
    with path.open('x', encoding='utf-8') as file:
        file.write(content + '\nSECRET_KEY=' + token_urlsafe(48) + '\n')
    print('Local .env created. Development only.')
