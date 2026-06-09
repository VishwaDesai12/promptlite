export const window = {
  createWebviewPanel: jest.fn(),
  showInputBox: jest.fn(),
  showInformationMessage: jest.fn(),
  showWarningMessage: jest.fn(),
};

export const workspace = {
  getConfiguration: jest.fn(() => ({
    get: (key: string, def: unknown) => def,
  })),
};

export const commands = {
  registerCommand: jest.fn(),
};

export const env = {
  clipboard: {
    readText: jest.fn(),
    writeText: jest.fn(),
  },
};

export const chat = {
  createChatParticipant: jest.fn(() => ({
    iconPath: null,
  })),
};

export const ViewColumn = { Beside: 2 };

export class ThemeIcon {
  constructor(public id: string) {}
}

export const SecretStorage = {};
