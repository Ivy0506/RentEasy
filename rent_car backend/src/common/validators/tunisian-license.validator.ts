import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

export function IsTunisianLicense(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isTunisianLicense',
      target: object.constructor,
      propertyName: propertyName,
      options: {
        message: 'Le numéro de permis doit être composé de 8 chiffres et ne peut pas commencer par 0',
        ...validationOptions,
      },
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          
          // Must be exactly 8 digits
          if (!/^\d{8}$/.test(value)) return false;
          
          // Optional: Cannot start with 0
          if (value.startsWith('0')) return false;
          
          return true;
        },
      },
    });
  };
} 