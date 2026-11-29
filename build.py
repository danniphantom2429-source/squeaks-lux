from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
from hashlib import sha256
parts = sorted(Path("assets").glob("pdf-lib-*.part"))
archive = b"".join(part.read_bytes() for part in parts)
assert sha256(archive).hexdigest() == "47e4ee9b3689c83f2f815cdcf60028423cfe501e9905eefea612805c990f990d"
with ZipFile(BytesIO(archive)) as bundle:
    bundle.extractall("dist")
