import { UnitRepository } from '../units';
import { SessionManager, PlayerId } from '../sessions';
import { PlayerInputPayload } from './protocol';
import { Position } from '../units/types';

export class PlayerInputHandler {
  private unitRepository: UnitRepository;
  private sessionManager: SessionManager;

  constructor(unitRepository: UnitRepository, sessionManager: SessionManager) {
    this.unitRepository = unitRepository;
    this.sessionManager = sessionManager;
  }

  applyPlayerInputs(inputs: Map<PlayerId, PlayerInputPayload[]>): void {
    for (const [playerId, inputList] of inputs.entries()) {
      const player = this.sessionManager.getPlayer(playerId);
      if (!player || !player.unitId) {
        continue;
      }

      const unit = this.unitRepository.get(player.unitId);
      if (!unit || !unit.alive) {
        continue;
      }

      // Process latest input
      if (inputList.length > 0) {
        const latestInput = inputList[inputList.length - 1];
        this.applyMovement(unit.id, latestInput.movement);
        // Actions can be processed later (e.g., attack, abilities)
      }
    }
  }

  private applyMovement(unitId: string, movement: { x: number; y: number }): void {
    const unit = this.unitRepository.get(unitId);
    if (!unit || !unit.alive) {
      return;
    }

    // Normalize movement vector
    const magnitude = Math.sqrt(movement.x * movement.x + movement.y * movement.y);
    if (magnitude === 0) {
      return;
    }

    const normalizedX = movement.x / magnitude;
    const normalizedY = movement.y / magnitude;

    // Apply movement based on unit's move speed
    const moveSpeed = unit.stats.moveSpeed;
    const newPosition: Position = {
      x: unit.position.x + normalizedX * moveSpeed,
      y: unit.position.y + normalizedY * moveSpeed,
    };

    unit.position = newPosition;
  }
}
