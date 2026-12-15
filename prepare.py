from pathlib import Path
from zipfile import ZipFile

with ZipFile('upstream.zip') as archive:
    for item in archive.infolist():
        path = item.filename.partition('/')[2]
        if not path.startswith(('src/', 'public/', 'tests/', 'e2e/')) and path not in ('svelte.config.js', 'tsconfig.json', 'playwright.config.ts', 'vite.config.ts', 'vitest.config.ts', '.gitignore'):
            continue
        dest = Path(path)
        if item.is_dir() or dest.exists() or '..' in dest.parts:
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(archive.read(item))
Path('index.html').write_bytes(Path('original.html').read_bytes())
