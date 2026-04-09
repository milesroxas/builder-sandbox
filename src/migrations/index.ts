import * as migration_20260322_233115_initial from './20260322_233115_initial'
import * as migration_20260408_224058 from './20260408_224058'
import * as migration_20260408_230826 from './20260408_230826'

export const migrations = [
  {
    up: migration_20260322_233115_initial.up,
    down: migration_20260322_233115_initial.down,
    name: '20260322_233115_initial',
  },
  {
    up: migration_20260408_224058.up,
    down: migration_20260408_224058.down,
    name: '20260408_224058',
  },
  {
    up: migration_20260408_230826.up,
    down: migration_20260408_230826.down,
    name: '20260408_230826',
  },
]
