import { useNetworkProvider } from 'hooks';
import { TransactionOnNetwork } from 'lib/sdkCore';

export interface TransactionFetchResult {
  transaction: TransactionOnNetwork;
  raw: any;
}

export const useGetTransaction = () => {
  const { get } = useNetworkProvider();

  const getTransaction = async ({
    hash
  }: {
    hash: string;
  }): Promise<TransactionFetchResult | undefined> => {
    const url = `transactions/${hash}`;
    const response = await get({ url });
    if (response?.data) {
      const transaction = TransactionOnNetwork.fromApiHttpResponse(
        response.data.hash,
        response.data
      );

      return { transaction, raw: response.data };
    }

    return;
  };

  return getTransaction;
};
