// src/avis/repositories/avis.repository.ts
import { EntityRepository, Repository } from 'typeorm';
import { Avis } from '../entities/avis.entity';

@EntityRepository(Avis)
export class AvisRepository extends Repository<Avis> {
  // Tu peux ajouter ici des méthodes personnalisées pour manipuler les données Avis
}
