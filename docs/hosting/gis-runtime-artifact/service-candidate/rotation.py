"""GIS-only activation coordinator. Requires a validated owner registration,
a staged service that has passed the in-unit credential challenge, independently
compared public projections, and a durable state journal. Not an entrypoint.
"""
from service_enrollment import require, encode, decode, sha

START="OWNER_AND_CUSTODY_VERIFIED"
FROZEN="DELIVERY_PAUSED"
ARMED="REGISTRATION_QUALIFICATION"
RESTORED="HISTORIC_RESTORED"
PUBLISHABLE="PUBLIC_FILES_VERIFIED"
LIVE="SERVICE_INSTALLED"
CONFIRMED="QUALIFIED"
REVERTED="REVERTED"
STATES=(START,FROZEN,ARMED,RESTORED,PUBLISHABLE,LIVE,CONFIRMED,REVERTED)
class Rotation:
    def __init__(self,ops,registration,prior,proposed):
        self.ops=ops
        self.serial=sha(registration)
        self.old=prior
        self.new=proposed
        require(set(prior)==set(proposed)=={"authority","config"} and
                all(prior[x]!=proposed[x] and type(prior[x])==type(proposed[x])==bytes and
                    0<len(prior[x])<=256 and 0<len(proposed[x])<=256 for x in prior),"distinct profiles")
        self.bind=dict(mandate=self.serial,prior={k:sha(v) for k,v in prior.items()},
                       proposed={k:sha(v) for k,v in proposed.items()})
    def mark(self,phase):
        require(phase in STATES,"journal phase")
        self.ops.record(encode(dict(**self.bind,phase=phase)))
        require(self.phase()==phase,"journal readback")
    def phase(self):
        raw=self.ops.last()
        if raw is None:return
        entry=decode(raw,4096)
        state=entry.pop("phase")
        require(state in STATES and entry==self.bind,"unrelated journal")
        return state
    def pause(self):
        self.ops.no_pending()
        self.ops.close_inputs()
        self.ops.require_idle()
        self.ops.no_pending()
    def change(self,after):
        self.ops.require_idle()
        self.ops.no_pending()
        self.ops.backup_matches(self.old)
        for key in ("authority","config"):
            current=self.ops.read(key)
            require(current in (self.old[key],self.new[key]),"unexpected active profile")
        for key in ("authority","config"):
            current=self.ops.read(key)
            if current!=after[key]:
                require(current==(self.old if after==self.new else self.new)[key],"profile changed")
                self.ops.replace_checked(key,current,after[key])
        self.ops.assert_profile(after)
    def recover(self):
        # Recovery is explicit. Never re-submit a release or resume forward.
        phase=self.phase()
        require(phase not in (None,CONFIRMED,REVERTED),"no incomplete switch")
        self.ops.backup_matches(self.old)
        self.pause()
        self.change(self.old)
        self.ops.verify_original()
        self.ops.enable_original()
        self.ops.verify_original_ready()
        self.mark(REVERTED)
    def run(self):
        require(self.phase() is None,"reconcile prior state first")
        self.ops.verify_prepared(self.serial)
        self.ops.backup_matches(self.old)
        self.ops.assert_profile(self.old)
        self.ops.no_pending()
        self.mark(START)
        try:
            self.pause()
            self.mark(FROZEN)
            self.ops.verify_credential()
            self.mark(ARMED)
            self.change(self.new)
            self.ops.qualify_isolated()
            self.change(self.old)
            self.ops.verify_original()
            self.mark(RESTORED)
            # Do not expose a credential to unqualified clients. The new
            # profile remains isolated until both public launchers match.
            self.ops.verify_public_projection()
            self.mark(PUBLISHABLE)
            self.ops.require_idle()
            self.change(self.new)
            self.ops.qualify_isolated()
            self.ops.verify_public_projection()
            self.mark(LIVE)
            self.ops.open_verified()
            self.ops.confirm_live()
            self.mark(CONFIRMED)
        except BaseException:
            if self.phase() not in (None,CONFIRMED,REVERTED): self.recover()
            raise
