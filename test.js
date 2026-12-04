const test = require('brittle')
const { MachO, ELF, PE } = require('.')

test('MachO executable, parse arm64', (t) => {
  const exe = require('./test/fixtures/executable/darwin-arm64/exe', {
    with: { type: 'binary' }
  })

  const binary = MachO.FatBinary.parse(exe)

  t.comment(binary)
  t.ok(binary)
})

test('MachO executable, parse x64', (t) => {
  const exe = require('./test/fixtures/executable/darwin-x64/exe', {
    with: { type: 'binary' }
  })

  const binary = MachO.FatBinary.parse(exe)

  t.comment(binary)
  t.ok(binary)
})

test('MachO executable, merge arm64 and x64', (t) => {
  const arm64 = require('./test/fixtures/executable/darwin-arm64/exe', {
    with: { type: 'binary' }
  })

  const x64 = require('./test/fixtures/executable/darwin-x64/exe', {
    with: { type: 'binary' }
  })

  const binary = MachO.FatBinary.merge([MachO.FatBinary.parse(arm64), MachO.FatBinary.parse(x64)])

  t.comment(binary)
  t.ok(binary)
})

test('MachO executable, add segment command', (t) => {
  const exe = require('./test/fixtures/executable/darwin-arm64/exe', {
    with: { type: 'binary' }
  })

  const fat = MachO.FatBinary.parse(exe)
  const binary = fat.at(0)
  const section = new MachO.Section('__bundle', Buffer.alloc(16, 0x41))
  const segment = new MachO.SegmentCommand('__BARE')

  segment.maxProtection = MachO.SegmentCommand.VM_PROTECTIONS.READ
  segment.initialProtection = MachO.SegmentCommand.VM_PROTECTIONS.READ
  segment.addSection(section)

  binary.addSegmentCommand(segment)

  t.ok(fat.toBuffer().byteLength > exe.byteLength)
})

test('MachO shared library, parse arm64', (t) => {
  const exe = require('./test/fixtures/shared-library/darwin-arm64/liblib.dylib', {
    with: { type: 'binary' }
  })

  const binary = MachO.FatBinary.parse(exe)

  t.comment(binary)
  t.ok(binary)
})

test('ELF executable, parse arm64', (t) => {
  const exe = require('./test/fixtures/executable/linux-arm64/exe', {
    with: { type: 'binary' }
  })

  const binary = ELF.Binary.parse(exe)

  t.comment(binary)
  t.ok(binary)
})

test('ELF executable, strings with a NUL', (t) => {
  const exe = require('./test/fixtures/executable/linux-arm64/exe', {
    with: { type: 'binary' }
  })

  const binary = ELF.Binary.parse(exe)

  t.exception.all(() => binary.addLibrary('libsafe.so\0.evil'), TypeError)
  t.exception.all(() => binary.toDisk('out\0.txt'), TypeError)
})

test('ELF shared library, parse arm64', (t) => {
  const lib = require('./test/fixtures/shared-library/linux-arm64/liblib.so', {
    with: { type: 'binary' }
  })

  const binary = ELF.Binary.parse(lib)

  t.comment(binary)
  t.ok(binary)
})

test('ELF shared library, rpath', (t) => {
  const lib = require('./test/fixtures/shared-library/linux-arm64/liblib.so', {
    with: { type: 'binary' }
  })

  let binary = ELF.Binary.parse(lib)

  binary.addDynamicEntry(new ELF.DynamicEntry.RPath('/usr/lib'))

  binary = ELF.Binary.parse(binary.toBuffer())

  const rpath = binary.getDynamicEntry(ELF.DynamicEntry.TAG.RPATH)

  t.is(rpath.rpath, '/usr/lib')

  rpath.rpath = '$ORIGIN'

  binary = ELF.Binary.parse(binary.toBuffer())

  t.is(binary.getDynamicEntry(ELF.DynamicEntry.TAG.RPATH).rpath, '$ORIGIN')
})

test('ELF shared library, packed relocations shifted by an added segment', (t) => {
  const lib = require('./test/fixtures/packed-relocations/android-arm/liblib.so', {
    with: { type: 'binary' }
  })

  let binary = ELF.Binary.parse(lib)

  binary.getDynamicEntry(ELF.DynamicEntry.TAG.SONAME).name = 'liblib.1.2.3.so'

  binary = ELF.Binary.parse(binary.toBuffer())

  t.is(binary.getDynamicEntry(ELF.DynamicEntry.TAG.SONAME).name, 'liblib.1.2.3.so')
})

test('PE delay-load library, imports', (t) => {
  const lib = require('./test/fixtures/delay-load/win32-x64/lib.dll', {
    with: { type: 'binary' }
  })

  const binary = PE.Binary.parse(lib)

  t.alike(
    [...binary.imports].map((entry) => entry.name),
    ['KERNEL32.dll']
  )
})

test('PE delay-load library, delay imports', (t) => {
  const lib = require('./test/fixtures/delay-load/win32-x64/lib.dll', {
    with: { type: 'binary' }
  })

  const binary = PE.Binary.parse(lib)

  t.alike(
    [...binary.delayImports].map((entry) => entry.name),
    ['USER32.dll']
  )
})
