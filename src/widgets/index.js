// Widget registry: lesson JSON lists widget keys in "widgets": [...].
// Add a widget = write a component + one line here. Unknown keys are ignored.
import * as B from './basics.jsx'
import * as S from './system.jsx'
import * as V from './services.jsx'

export const widgets = {
  'roadmap': B.Roadmap, 'client-server': B.ClientServer, 'shell-layers': B.ShellLayers, 'kernel-house': B.KernelHouse,
  'bits': B.Bits, 'install-flow': B.InstallFlow, 'password': B.Password, 'sudo-flow': B.SudoFlow, 'fs-tree': B.FsTree,
  'tab-complete': B.TabComplete, 'pipe-flow': B.PipeFlow, 'cp-mv': B.CpMv, 'runlevels': B.Runlevels,
  'users-groups': S.UsersGroups, 'passwd-line': S.PasswdLine, 'apt-flow': S.AptFlow, 'net-config': S.NetConfig,
  'ls-decoder': S.LsDecoder, 'chmod-calc': S.ChmodCalc, 'disk-pipeline': S.DiskPipeline, 'fstab': S.Fstab,
  'raid': V.Raid, 'samba': V.Samba, 'cron': V.Cron, 'mitm': V.Mitm, 'web-request': V.WebRequest
}
