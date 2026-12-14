import { ValidationOptions, registerDecorator } from 'class-validator';

// Only non-empty strings are checked: other values and "" are left to @IsString(), @IsNotEmpty() and @IsEmail(),
// so a request gets one message per mistake

// Rejects strings of whitespace characters only, e.g. "   " or " \t\n "
export function IsNotBlank(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isNotBlank',
      target: object.constructor,
      propertyName: propertyName as string,
      options: { message: '$property must not be blank', ...validationOptions },
      validator: {
        validate: (value: unknown) => typeof value !== 'string' || value === '' || value.trim() !== '',
      },
    });
  };
}

// Rejects email addresses whose name part (before the last @) is blank, also in the quoted form "   "@example.com,
// which @IsEmail() accepts
export function HasNonBlankEmailNamePart(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'hasNonBlankEmailNamePart',
      target: object.constructor,
      propertyName: propertyName as string,
      options: { message: '$property must not have a blank name part', ...validationOptions },
      validator: {
        validate: (value: unknown) => {
          if (typeof value !== 'string' || !value.includes('@')) {
            return true;
          }
          const namePart = value.slice(0, value.lastIndexOf('@'));
          const unquoted = /^".*"$/s.test(namePart) ? namePart.slice(1, -1).replace(/\\(.)/gs, '$1') : namePart;
          return unquoted.trim() !== '';
        },
      },
    });
  };
}
