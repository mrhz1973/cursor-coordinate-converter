"""Read-only decision model for independently observed maintenance gates.

This module is NOT an administrative entrypoint or a way to authorize
production actions. All observations are inputs from an independent review.
It never creates, revokes or clears a record, or calls systemd.
"""
from dataclasses import dataclass
import publication_model as m


@dataclass(frozen=True)
class MaintenanceObservation:
    socket_stopped: bool
    publisher_stopped: bool
    recovery_stopped: bool
    open_requests: int
    configuration_verified: bool
    journal_present: bool
    latch_present: bool
    latch_valid: bool
    permit_present: bool
    approval_present: bool
    evidence_present: bool
    records_archived: bool
    current: m.Identity
    active: m.Snapshot
    readiness: m.EndpointProof
    independent_review: bool


def quiescent(obs):
    m.require(type(obs) is MaintenanceObservation,"maintenance observation")
    m.require(obs.socket_stopped is True and obs.publisher_stopped is True and
              obs.recovery_stopped is True and type(obs.open_requests) is int and
              obs.open_requests==0,"publisher and admission must be quiescent")
    m.require(obs.configuration_verified is True and obs.independent_review is True,
              "independent maintenance gate")


def revoke_eligible(obs):
    """Revoke approval first, then permit/evidence; preserve journal/latch.

    No mutation is implemented. The administrative procedure archives the
    exact records before changes and checks their absence afterward.
    """
    quiescent(obs)
    m.require(obs.records_archived is True,"archive evidence before revocation")
    return "REVOCATION_ELIGIBLE_SCOPED"


def rearm_eligible(obs,known):
    """A future independent administrative rearm may clear only the latch.

    Recovery must already have reconciled and removed the journal. A fresh
    permit is a distinct gate after rearm; old approvals must be absent.
    """
    quiescent(obs)
    m.require(obs.journal_present is False and obs.latch_present is True and
              obs.latch_valid is True,"journal/latch not reconciled")
    m.require(obs.records_archived is True and obs.permit_present is False and
              obs.approval_present is False and obs.evidence_present is False,
              "old authority records not revoked")
    m.require(type(known) is tuple and len(known)>0 and
              all(type(i) is m.Identity for i in known) and
              type(obs.current) is m.Identity and obs.current in known,
              "unrecognized release state")
    m.require(type(obs.active) is m.Snapshot and
              obs.active.identity==obs.current,"active/current mismatch")
    obs.active.validate()
    m.require(type(obs.readiness) is m.EndpointProof and
              obs.readiness.matches(obs.active),"live readiness not verified")
    return "REARM_ELIGIBLE_SCOPED"
