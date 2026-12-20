
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class Landmark:
    name: str
    x: float
    y: float
    z: float
    visibility: float

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class PoseData:
    landmarks: List[Landmark] = field(default_factory=list)
    tracking_confidence: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "landmarks": [
                landmark.to_dict()
                for landmark in self.landmarks
            ],
            "tracking_confidence": self.tracking_confidence,
        }


@dataclass
class MovementData:
    phase: str = "unknown"
    repetition: int = 0
    rep_status: str = "idle"
    events: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class TrustData:
    reliability: float = 0.0
    warnings: List[str] = field(default_factory=list)
    evidence: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class AIFrame:
    exercise: str
    timestamp_ms: int
    frame_id: int
    pose: PoseData
    movement: MovementData = field(default_factory=MovementData)
    metrics: Dict[str, float] = field(default_factory=dict)
    trust: TrustData = field(default_factory=TrustData)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "exercise": self.exercise,
            "timestamp_ms": self.timestamp_ms,
            "frame_id": self.frame_id,
            "pose": self.pose.to_dict(),
            "movement": self.movement.to_dict(),
            "metrics": self.metrics,
            "trust": self.trust.to_dict(),
        }

    def to_json(self) -> str:
        import json

        return json.dumps(self.to_dict())
