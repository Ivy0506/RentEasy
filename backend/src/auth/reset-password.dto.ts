import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, IsNotEmpty } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Nouveau mot de passe',
    example: 'nouveauMotDePasse123',
    minLength: 6
  })
  @IsString()
  @IsNotEmpty({ message: 'Le nouveau mot de passe est requis' })
  @MinLength(6, { message: 'Le mot de passe doit contenir au moins 6 caractères' })
  newPassword: string;
}

export class RequestPasswordResetDto {
  @ApiProperty({
    description: 'Email de l\'utilisateur',
    example: 'utilisateur@example.com'
  })
  @IsString()
  @IsNotEmpty({ message: 'L\'email est requis' })
  email: string;
}

export class ResetPasswordWithTokenDto {
  @ApiProperty({
    description: 'Token de réinitialisation',
    example: 'f2ebf7b81b94fab3b3ca61350c13252429def4c76c66ca4984b5c07e0dda8fce'
  })
  @IsString()
  @IsNotEmpty({ message: 'Le token est requis' })
  token: string;

  @ApiProperty({
    description: 'Nouveau mot de passe',
    example: 'nouveauMotDePasse123',
    minLength: 6
  })
  @IsString()
  @IsNotEmpty({ message: 'Le nouveau mot de passe est requis' })
  @MinLength(6, { message: 'Le mot de passe doit contenir au moins 6 caractères' })
  newPassword: string;
} 