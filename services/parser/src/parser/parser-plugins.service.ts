import { Injectable } from '@nestjs/common';
import { ParserPlugin, ParsedTransactionData, AccountInfo } from '@transaction-parser/shared-types';

@Injectable()
export class ParserPluginsService {
  private plugins: ParserPlugin[] = [];

  constructor() {
    this.registerDefaultPlugins();
  }

  private registerDefaultPlugins(): void {
    // Register default parser plugins
    this.plugins.push(
      new HDFCParserPlugin(),
      new ICICIParserPlugin(),
      new SBIParserPlugin(),
      new GenericParserPlugin(),
    );
  }

  findMatchingPlugin(textContent: string, filename: string): ParserPlugin | null {
    for (const plugin of this.plugins) {
      if (this.isPluginMatch(plugin, textContent, filename)) {
        return plugin;
      }
    }
    return null;
  }

  private isPluginMatch(plugin: ParserPlugin, textContent: string, filename: string): boolean {
    // Check if any supported bank names are found in the content
    const contentLower = textContent.toLowerCase();
    const filenameLower = filename.toLowerCase();

    return plugin.supportedBanks.some(bank => 
      contentLower.includes(bank.toLowerCase()) || 
      filenameLower.includes(bank.toLowerCase())
    );
  }

  registerPlugin(plugin: ParserPlugin): void {
    this.plugins.push(plugin);
  }
}

// Example parser plugins for different banks
class HDFCParserPlugin implements ParserPlugin {
  name = 'HDFC Bank Parser';
  supportedFormats = ['pdf', 'xlsx', 'csv'];
  supportedBanks = ['HDFC', 'HDFC Bank'];

  async parse(fileBuffer: Buffer, password?: string): Promise<{
    transactions: ParsedTransactionData[];
    accountInfo: AccountInfo;
  }> {
    // HDFC-specific parsing logic would go here
    // This is a simplified example
    return {
      transactions: [],
      accountInfo: {
        accountName: 'HDFC Account',
        institution: 'HDFC Bank',
        accountType: 'Savings',
      },
    };
  }
}

class ICICIParserPlugin implements ParserPlugin {
  name = 'ICICI Bank Parser';
  supportedFormats = ['pdf', 'xlsx', 'csv'];
  supportedBanks = ['ICICI', 'ICICI Bank'];

  async parse(fileBuffer: Buffer, password?: string): Promise<{
    transactions: ParsedTransactionData[];
    accountInfo: AccountInfo;
  }> {
    // ICICI-specific parsing logic would go here
    return {
      transactions: [],
      accountInfo: {
        accountName: 'ICICI Account',
        institution: 'ICICI Bank',
        accountType: 'Savings',
      },
    };
  }
}

class SBIParserPlugin implements ParserPlugin {
  name = 'SBI Bank Parser';
  supportedFormats = ['pdf', 'xlsx', 'csv'];
  supportedBanks = ['SBI', 'State Bank of India'];

  async parse(fileBuffer: Buffer, password?: string): Promise<{
    transactions: ParsedTransactionData[];
    accountInfo: AccountInfo;
  }> {
    // SBI-specific parsing logic would go here
    return {
      transactions: [],
      accountInfo: {
        accountName: 'SBI Account',
        institution: 'State Bank of India',
        accountType: 'Savings',
      },
    };
  }
}

class GenericParserPlugin implements ParserPlugin {
  name = 'Generic Parser';
  supportedFormats = ['pdf', 'xlsx', 'csv'];
  supportedBanks = ['*']; // Matches any bank

  async parse(fileBuffer: Buffer, password?: string): Promise<{
    transactions: ParsedTransactionData[];
    accountInfo: AccountInfo;
  }> {
    // Generic parsing logic for unknown banks
    return {
      transactions: [],
      accountInfo: {
        accountName: 'Generic Account',
        institution: 'Unknown Bank',
        accountType: 'Savings',
      },
    };
  }
}
