import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agence } from './entities/agence.entity';

import { UpdateAgenceDto } from './dtos/update-agence.dto';
import { CreateAgenceDto } from './dtos/create-agence.dto';
import { Role } from 'src/roles/roles.enum';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Categorie } from 'src/categorie/entites/categorie.entity';

@Injectable()
export class AgenceService {
  constructor(
    @InjectRepository(Agence)
    private readonly agenceRepository: Repository<Agence>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Vehicule)
    private readonly vehicleRepository: Repository<Vehicule>,
    @InjectRepository(Categorie)
    private readonly categorieRepository: Repository<Categorie>,
  ) { }

  // Créer une agence
  async create(createAgenceDto: CreateAgenceDto, userId: string): Promise<Agence> {
    console.log('Création d\'agence initiée par utilisateur ID:', userId);
    console.log('Données d\'agence reçues:', createAgenceDto);

    const {
      nom,
      email,
      matriculeFiscal,
      telephone,
      adresse,
      ville,
      pays,
      codePostal,
      horairesOuverture,
      horairesFermeture,
      image,
      adminAgenceId,
    } = createAgenceDto;

    // Get the user making the request
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      console.log(`Erreur: Utilisateur ${userId} non trouvé`);
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier que l'utilisateur est un SUPER_ADMIN
    if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Seul un super administrateur peut créer une agence');
    }

    // Vérifier qu'un adminAgenceId est fourni
    if (!adminAgenceId) {
      throw new BadRequestException('Veuillez spécifier un administrateur d\'agence (adminAgenceId)');
    }

    // Vérifier que l'admin d'agence existe
    const adminAgence = await this.userRepository.findOne({
      where: { id: adminAgenceId }
    });

    if (!adminAgence) {
      throw new NotFoundException(`Aucun utilisateur trouvé avec l'ID ${adminAgenceId}`);
    }

    // Vérifier que l'utilisateur a le rôle ADMIN_AGENCE
    if (adminAgence.role !== Role.ADMIN_AGENCE) {
      throw new BadRequestException(`L'utilisateur avec l'ID ${adminAgenceId} n'a pas le rôle 'admin_agence'. Rôle actuel: ${adminAgence.role}`);
    }

    // Vérifier que l'admin d'agence n'a pas déjà une agence
    const existingAgence = await this.findAgenceByAdminId(adminAgenceId);
    if (existingAgence) {
      throw new BadRequestException(`L'administrateur d'agence avec l'ID ${adminAgenceId} est déjà assigné à l'agence: ${existingAgence.nom}`);
    }

    // Créer l'objet agence
    const newAgence = this.agenceRepository.create({
      nom,
      email,
      matriculeFiscal,
      telephone,
      adresse,
      ville,
      pays,
      codePostal,
      horairesOuverture,
      horairesFermeture,
      image,
      adminAgence
    });

    try {
      const savedAgence = await this.agenceRepository.save(newAgence);
      console.log(`Agence créée avec succès: ${savedAgence.id}`);

      // Update the admin_agence user with the agenceId
      adminAgence.agenceId = savedAgence.id;
      await this.userRepository.save(adminAgence);
      console.log(`Mise à jour de l'utilisateur admin_agence (${adminAgenceId}) avec l'agenceId: ${savedAgence.id}`);

      return savedAgence;
    } catch (error) {
      console.log(`Erreur lors de la sauvegarde de l'agence:`, error);
      throw new BadRequestException(`Erreur lors de la création de l'agence: ${error.message}`);
    }
  }

  // Helper method to find an agency by admin ID
  private async findAgenceByAdminId(adminId: string): Promise<Agence | null> {
    try {
      console.log(`Searching for agency with adminAgenceId: ${adminId}`);

      // Use a raw query to ensure we get accurate results
      const result = await this.agenceRepository.createQueryBuilder('agence')
        .leftJoinAndSelect('agence.adminAgence', 'user')
        .where('user.id = :adminId', { adminId })
        .getOne();

      console.log(`Search result:`, result ? { id: result.id, nom: result.nom } : 'No agency found');
      return result;
    } catch (error) {
      console.error('Error finding agency by admin ID:', error);
      return null;
    }
  }

  // Obtenir toutes les agences
  async findAll(userId?: string): Promise<Agence[]> {
    // Si un ID utilisateur est fourni, vérifier son rôle
    if (userId) {
      const user = await this.userRepository.findOne({
        where: { id: userId }
      });

      // Si c'est un admin d'agence, retourner uniquement son agence
      if (user && user.role === Role.ADMIN_AGENCE) {
        return this.agenceRepository.find({
          where: { adminAgence: { id: userId } },
          relations: ['vehicules', 'parametres', 'adminAgence']
        });
      }
    }

    // Par défaut (ou pour un super admin), retourner toutes les agences
    return await this.agenceRepository.find({
      relations: ['vehicules', 'parametres', 'adminAgence']
    });
  }

  // Obtenir une agence par ID
  async findOne(id: string, userId?: string): Promise<Agence> {
    const agence = await this.agenceRepository.findOne({
      where: { id },
      relations: ['vehicules', 'parametres', 'adminAgence']
    });

    if (!agence) {
      throw new NotFoundException(`Agence avec l'ID ${id} non trouvée`);
    }

    // Si un ID utilisateur est fourni, vérifier les permissions
    if (userId) {
      const user = await this.userRepository.findOne({
        where: { id: userId }
      });

      // Si c'est un admin d'agence qui n'est pas admin de cette agence
      if (user && user.role === Role.ADMIN_AGENCE && agence.adminAgence.id !== userId) {
        throw new ForbiddenException('Vous ne pouvez consulter que votre propre agence');
      }
    }

    return agence;
  }

  // Modifier une agence
  async update(id: string, updateAgenceDto: Partial<CreateAgenceDto>, userId: string): Promise<Agence> {
    const agence = await this.findOne(id);
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier les permissions
    if (currentUser.role !== Role.SUPER_ADMIN) {
      // Si c'est un admin d'agence, vérifier qu'il est admin de cette agence
      if (currentUser.role === Role.ADMIN_AGENCE && agence.adminAgence.id !== userId) {
        throw new ForbiddenException('Vous ne pouvez modifier que votre propre agence');
      } else if (currentUser.role !== Role.ADMIN_AGENCE) {
        throw new ForbiddenException('Seul un super administrateur ou l\'administrateur de l\'agence peut la modifier');
      }

      // Un admin d'agence ne peut pas changer l'administrateur
      if (updateAgenceDto.adminAgenceId && updateAgenceDto.adminAgenceId !== userId) {
        throw new ForbiddenException('Un administrateur d\'agence ne peut pas transférer la gestion de son agence');
      }
    }

    // Traiter le changement d'administrateur (seulement pour un super admin)
    if (updateAgenceDto.adminAgenceId && currentUser.role === Role.SUPER_ADMIN) {
      let newAdminAgence: User;

      try {
        newAdminAgence = await this.userRepository.findOneOrFail({
          where: { id: updateAgenceDto.adminAgenceId }
        });
      } catch (error) {
        throw new NotFoundException(`Aucun utilisateur trouvé avec l'ID ${updateAgenceDto.adminAgenceId}`);
      }

      if (newAdminAgence.role !== Role.ADMIN_AGENCE) {
        throw new BadRequestException(`L'utilisateur doit avoir le rôle 'admin_agence'. Rôle actuel: ${newAdminAgence.role}`);
      }

      // Vérifier que le nouvel admin n'a pas déjà une agence (sauf s'il s'agit de la même)
      if (agence.adminAgence.id !== updateAgenceDto.adminAgenceId) {
        const existingAgence = await this.agenceRepository.findOne({
          where: { adminAgence: { id: updateAgenceDto.adminAgenceId } }
        });

        if (existingAgence) {
          throw new BadRequestException(`L'administrateur d'agence est déjà assigné à une autre agence`);
        }

        // Retirer l'agenceId de l'ancien administrateur
        const oldAdminAgence = agence.adminAgence;
        if (oldAdminAgence) {
          oldAdminAgence.agenceId = null as unknown as string;
          await this.userRepository.save(oldAdminAgence);
        }

        // Affecter l'agenceId au nouvel administrateur
        newAdminAgence.agenceId = id;
        await this.userRepository.save(newAdminAgence);
      }

      agence.adminAgence = newAdminAgence;
    }

    // Mettre à jour les autres champs
    const fieldsToUpdate = { ...updateAgenceDto };
    delete fieldsToUpdate.adminAgenceId; // Déjà traité séparément

    Object.assign(agence, fieldsToUpdate);
    return await this.agenceRepository.save(agence);
  }

  // Supprimer une agence
  async delete(id: string, userId: string): Promise<{ message: string }> {
    const agence = await this.findOne(id);
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Seul un super admin peut supprimer une agence
    if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('Seul un super administrateur peut supprimer une agence');
    }

    // Réinitialiser l'agenceId de l'admin d'agence
    if (agence.adminAgence) {
      agence.adminAgence.agenceId = null as unknown as string;
      await this.userRepository.save(agence.adminAgence);
      console.log(`Réinitialisation de l'agenceId pour l'admin d'agence: ${agence.adminAgence.id}`);
    }

    await this.agenceRepository.delete(id);
    return { message: 'Agence supprimée avec succès' };
  }

  // Obtenir les statistiques des agences
  async getAgenceStats(userId: string) {
    try {
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: ['agences']
      });

      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
      }

      // Préparer les statistiques selon le rôle de l'utilisateur
      if (user.role === Role.SUPER_ADMIN) {
        // Pour un super admin, récupérer les statistiques globales
        const totalAgences = await this.agenceRepository.count();
        const adminAgences = await this.userRepository.count({
          where: { role: Role.ADMIN_AGENCE }
        });

        // Récupérer le nombre total de véhicules
        const agences = await this.agenceRepository.find({
          relations: ['vehicules', 'adminAgence']
        });

        const totalVehicules = agences.reduce((sum, agence) =>
          sum + (agence.vehicules ? agence.vehicules.length : 0), 0);

        return {
          totalAgences,
          adminAgences,
          totalVehicules,
          agences: agences.map(agence => ({
            id: agence.id,
            nom: agence.nom,
            adminAgence: agence.adminAgence ? {
              id: agence.adminAgence.id,
              nom: agence.adminAgence.nom,
              prenom: agence.adminAgence.prenom,
              email: agence.adminAgence.email
            } : null,
            vehiculesCount: agence.vehicules ? agence.vehicules.length : 0
          }))
        };
      } else if (user.role === Role.ADMIN_AGENCE) {
        // Pour un admin d'agence, récupérer seulement les statistiques de son agence
        const agences = await this.agenceRepository.find({
          where: { adminAgence: { id: userId } },
          relations: ['vehicules', 'adminAgence', 'parametres']
        });

        if (agences.length === 0) {
          return {
            totalAgences: 0,
            totalVehicules: 0,
            agences: []
          };
        }

        const totalVehicules = agences.reduce((sum, agence) =>
          sum + (agence.vehicules ? agence.vehicules.length : 0), 0);

        return {
          totalAgences: agences.length,
          totalVehicules,
          agences: agences.map(agence => ({
            id: agence.id,
            nom: agence.nom,
            ville: agence.ville,
            pays: agence.pays,
            adminAgence: agence.adminAgence ? {
              id: agence.adminAgence.id,
              nom: agence.adminAgence.nom,
              prenom: agence.adminAgence.prenom,
              email: agence.adminAgence.email
            } : null,
            vehiculesCount: agence.vehicules ? agence.vehicules.length : 0,
            parametres: agence.parametres || []
          }))
        };
      }

      throw new ForbiddenException('Rôle non autorisé pour accéder aux statistiques');
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      console.error('Erreur lors de la récupération des statistiques:', error);
      throw new BadRequestException(`Erreur lors de la récupération des statistiques: ${error.message}`);
    }
  }

  // Obtenir toutes les agences (méthode publique sans vérification d'authentification)
  async findAllPublic(): Promise<Agence[]> {
    return await this.agenceRepository.find({
      relations: ['vehicules', 'parametres', 'adminAgence']
    });
  }

  // Obtenir une agence par ID (méthode publique sans vérification d'authentification)
  async findOnePublic(id: string): Promise<Agence> {
    const agence = await this.agenceRepository.findOne({
      where: { id },
      relations: ['vehicules', 'parametres', 'adminAgence']
    });

    if (!agence) {
      throw new NotFoundException(`Agence avec l'ID ${id} non trouvée`);
    }

    return agence;
  }

  // Obtenir tous les véhicules d'une catégorie spécifique
  async findByCategorie(categorieId: number): Promise<Vehicule[]> {
    const categorie = await this.categorieRepository.findOne({
      where: { id: categorieId }
    });

    if (!categorie) {
      throw new NotFoundException(`Catégorie avec ID ${categorieId} non trouvée`);
    }

    return this.vehicleRepository.find({
      where: { categorie: { id: categorieId } },
      relations: ['agence', 'categorie', 'modele', 'modele.marque']
    });
  }
}
