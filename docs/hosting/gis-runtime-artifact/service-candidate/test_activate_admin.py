"""Read-only activation contract tests. No systemd, network, or root access."""
from pathlib import Path
import tempfile,unittest,os,stat,sys
from unittest.mock import patch,MagicMock
import activate_admin as w
import rotation as rot
import phase2_337 as p
from service_enrollment import encode
def properties():
    a=dict.fromkeys(('NoNewPrivileges','PrivateTmp','PrivateDevices','ProtectHome','ProtectKernelTunables',
                     'ProtectControlGroups','ProtectKernelModules','LockPersonality','RestrictSUIDSGID',
                     'ProtectKernelLogs','ProtectClock'),'yes')
    a.update(User=w.ACCT,Group=w.ACCT,Type='oneshot',WorkingDirectory=str(w.ROOT),UMask="0077",
        ProtectSystem='strict',ProtectProc='invisible',ReadOnlyPaths=str(p.SOURCE),
        InaccessiblePaths=' '.join(map(str,(p.PRIVATE,p.DATA/'authority',p.DATA/'decisions'))),
        ExecStart='{ path=/usr/bin/python3 ; argv[]=/usr/bin/python3 -ISB /opt/tmar-gis-web-signer/service_policy.py ; }')
    return a
class TestAdapter(unittest.TestCase):
    def test_isolation(self):
        w.validate_loaded(properties())
        for k,b in {'ExecStartPre':'other','ExecStartPost':'other','ExecReload':'other','User':'root',
                    'SupplementaryGroups':'other','Group':'root','PrivateDevices':'no','UMask':'0022',
                    'CapabilityBoundingSet':'cap_chown','ReadOnlyPaths':'','ProtectKernelLogs':'no',
                    'InaccessiblePaths':'','NoNewPrivileges':'no','WorkingDirectory':'/tmp',
                    'ProtectProc':'default','ExecStart':'other','ReadWritePaths':'/var/lib'}.items():
            with self.subTest(key=k),self.assertRaises(ValueError):w.validate_loaded(dict(properties(),**{k:b}))
    def test_read_once(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'a'
            f.write_bytes(b'yes')
            f.chmod(0o600)
            def read():return w.read_once(f,0o600,3,os.getuid(),os.getgid())
            self.assertEqual(read(),b'yes')
            f.chmod(0o644)
            with self.assertRaises(ValueError):read()
            f.chmod(0o600)
            os.link(f,Path(d)/'b')
            with self.assertRaises(ValueError):read()
            f.unlink()
            f.symlink_to(Path(d)/'b')
            with self.assertRaises(OSError):read()
    def test_active_consumer_not_interrupted(self):
        a=MagicMock()
        with patch.object(w,"live",return_value='active'),patch.object(w.p,'ctl') as ctl:
            with self.assertRaises(ValueError):w.Ops.close_inputs(a)
            ctl.assert_not_called()
    def test_pending_never_closed(self):
        a=MagicMock()
        a.no_pending.side_effect=ValueError
        with patch.object(w.p,'ctl') as ctl:
            with self.assertRaises(ValueError):w.Ops.close_inputs(a)
            ctl.assert_not_called()
    def test_only_exact_profile(self):
        a=MagicMock()
        a.old=dict(authority=b'prior')
        a.new=dict(authority=b'new')
        with self.assertRaises(ValueError):w.Ops.replace_checked(a,'authority',b'prior',b'other')
    def test_no_proof_from_an_old_run(self):
        with patch.object(w.p,"ctl"),patch.object(w,"quiet"),patch.object(w.p,"props",return_value=dict(
             Result="success",ExecMainCode="1",ExecMainStatus="0",ExecMainExitTimestampMonotonic="1")):
            with self.assertRaises(ValueError):w.unit_success(w.SVC)
    def test_staged_not_live(self):
        obj=MagicMock()
        obj.dest=Path('/var/backups/placeholder')
        txn=MagicMock()
        txn.phase.return_value=None
        with patch.object(w,'_locked',return_value=(obj,txn)),patch.object(w.p,'checked'),patch.object(w,'stage'),\
             patch.object(w,'live',side_effect=['active','active','inactive']):
            w.reconcile_only(None)
            obj.verify_original.assert_called_once()
            txn.recover.assert_not_called()
            txn.run.assert_not_called()
    def test_interruption_restores_only(self):
        obj=MagicMock()
        obj.dest=Path('/var/backups/placeholder')
        txn=MagicMock()
        txn.phase.side_effect=[rot.ARMED,rot.REVERTED]
        with patch.object(w,'_locked',return_value=(obj,txn)),patch.object(w.p,'checked'):
            w.reconcile_only(None)
            txn.recover.assert_called_once()
            txn.run.assert_not_called()
    def test_recovery_with_new_traffic_fails_closed(self):
        obj,txn=MagicMock(),MagicMock()
        obj.no_pending.side_effect=ValueError()
        with patch.object(w,'_locked',return_value=(obj,txn)):
            with self.assertRaises(ValueError):w.reconcile_only(None)
            txn.recover.assert_not_called()
    def test_no_old_pin(self):
        obj=MagicMock()
        obj.view={'client':b'anything'}
        with patch.object(w.p,'worker') as worker:
            with self.assertRaises(ValueError):w.Ops.check_projected_worker(obj)
            worker.assert_not_called()
