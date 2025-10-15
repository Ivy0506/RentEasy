import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from 'src/roles/roles.enum';
import { IsTunisianPhone } from 'src/common/validators/tunisian-phone.validator';
import { IsTunisianLicense } from 'src/common/validators/tunisian-license.validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'User last name' })
  nom?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'User first name' })
  prenom?: string;

  @IsOptional()
  @IsEmail()
  @ApiPropertyOptional({ description: 'User email' })
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @ApiPropertyOptional({ description: 'User password' })
  motDePasse?: string;

  @IsOptional()
  @IsString()
  @IsTunisianPhone()
  @ApiPropertyOptional({
    description: 'Numéro de téléphone tunisien (8 chiffres, commence par 2, 5, 9, 4 ou 7)',
    example: '25123456'
  })
  telephone?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'User address' })
  adresse?: string;

  @IsOptional()
  @IsEnum(Role)
  @ApiPropertyOptional({
    description: 'User role',
    enum: Role,
    enumName: 'Role'
  })
  role?: Role;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Agency ID if the user is associated with an agency' })
  agenceId?: string;

  @IsOptional()
  @IsString()
  @IsTunisianLicense()
  @ApiPropertyOptional({
    description: 'Numéro de permis de conduire tunisien (8 chiffres, ne commence pas par 0)',
    example: '12345678'
  })
  numeroPermis?: string;
}
