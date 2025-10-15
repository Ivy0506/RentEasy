import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Matches, Length, Validate } from 'class-validator';
import { MethodePaiement } from '../entities/reglement.entity';

// Custom validator for card expiration date
export class IsNotExpiredCardValidator {
  validate(value: string) {
    if (!value) return false;

    const [month, year] = value.split('/').map(part => parseInt(part.trim(), 10));
    if (isNaN(month) || isNaN(year)) return false;

    // Create date with full year (assuming 20XX for YY format)
    const expiryDate = new Date();
    expiryDate.setDate(1); // First day of month
    expiryDate.setMonth(month - 1); // Month is 0-indexed in JS Date
    expiryDate.setFullYear(2000 + year);

    // Set to last day of the expiry month
    expiryDate.setMonth(expiryDate.getMonth() + 1);
    expiryDate.setDate(0);

    // Compare with current date
    const currentDate = new Date();
    return expiryDate > currentDate;
  }

  defaultMessage() {
    return 'La date d\'expiration de la carte est dépassée ou invalide';
  }
}

export class CreateReglementDto {
  @IsNotEmpty()
  @ApiProperty({
    description: 'Méthode de paiement (carte uniquement)',
    enum: MethodePaiement,
    example: MethodePaiement.CARTE,
    default: MethodePaiement.CARTE
  })
  methode: MethodePaiement = MethodePaiement.CARTE;

  @IsInt()
  @IsNotEmpty()
  @ApiProperty({
    description: 'ID de la réservation à payer',
    example: 1
  })
  reservationId: number;

  // Champs pour le paiement par carte
  @IsNotEmpty({ message: 'Le numéro de carte est obligatoire' })
  @IsString()
  @Length(16, 16, { message: 'Le numéro de carte doit contenir exactement 16 chiffres' })
  @Matches(/^[0-9]+$/, { message: 'Le numéro de carte doit contenir uniquement des chiffres' })
  @ApiProperty({
    description: 'Numéro de carte bancaire (16 chiffres)',
    example: '1234567890123456'
  })
  numeroCarte: string;

  @IsNotEmpty({ message: 'Le nom du titulaire est obligatoire' })
  @IsString()
  @ApiProperty({
    description: 'Titulaire de la carte',
    example: 'Jean Dupont'
  })
  titulaireCarte: string;

  @IsNotEmpty({ message: 'La date d\'expiration est obligatoire' })
  @Matches(/^(0[1-9]|1[0-2])\/([0-9]{2})$/, {
    message: 'La date d\'expiration doit être au format MM/YY (ex: 12/25)'
  })
  @Validate(IsNotExpiredCardValidator, {
    message: 'La date d\'expiration ne peut pas être dans le passé'
  })
  @ApiProperty({
    description: 'Date d\'expiration au format MM/YY',
    example: '12/25'
  })
  dateExpiration: string;

  @IsNotEmpty({ message: 'Le code de sécurité est obligatoire' })
  @IsString()
  @Matches(/^[0-9]{3,4}$/, {
    message: 'Le code de sécurité doit contenir 3 ou 4 chiffres'
  })
  @ApiProperty({
    description: 'Code de sécurité de la carte (3 ou 4 chiffres)',
    example: '123'
  })
  numeroSecurite: string;
}
