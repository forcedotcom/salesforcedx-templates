# Unix ZIP metadata fixture

`unix.zip` contains an executable file and a symbolic link, encoded independently of Effect. Regenerate with Python 3:

```python
import zipfile, stat
with zipfile.ZipFile('unix.zip', 'w') as archive:
    for name, mode, content in [
        ('repo-main/run.sh', stat.S_IFREG | 0o755, b'#!/bin/sh\n'),
        ('repo-main/link', stat.S_IFLNK | 0o777, b'run.sh'),
    ]:
        entry = zipfile.ZipInfo(name)
        entry.create_system = 3
        entry.external_attr = mode << 16
        archive.writestr(entry, content)
```
