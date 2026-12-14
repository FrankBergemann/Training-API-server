import { validateSync } from 'class-validator';
import { HasNonBlankEmailNamePart, IsNotBlank } from './not-blank.validator';

class Sample {
  @IsNotBlank()
  name?: unknown;

  @HasNonBlankEmailNamePart()
  email?: unknown;
}

function messages(fields: Partial<Sample>): string[] {
  return validateSync(Object.assign(new Sample(), fields)).flatMap((error) => Object.values(error.constraints ?? {}));
}

describe('IsNotBlank', () => {
  it.each(['   ', ' \t\n '])('rejects the whitespace-only string %j', (name) => {
    expect(messages({ name })).toEqual(['name must not be blank']);
  });

  it.each(['John', ' John ', '', undefined, 5])('leaves %j to the other validators', (name) => {
    expect(messages({ name })).toEqual([]);
  });
});

describe('HasNonBlankEmailNamePart', () => {
  it.each(['"   "@example.com', '""@example.com', '"\\ "@example.com', '   @example.com'])('rejects %j', (email) => {
    expect(messages({ email })).toEqual(['email must not have a blank name part']);
  });

  it.each(['john@example.com', '"john doe"@example.com', '" a "@example.com', 'no-email', undefined])('accepts %j', (email) => {
    expect(messages({ email })).toEqual([]);
  });
});
