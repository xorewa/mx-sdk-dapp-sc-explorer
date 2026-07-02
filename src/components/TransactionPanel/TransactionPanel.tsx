import React, { useEffect, useState } from 'react';
import {
  faCircleNotch,
  faCogs,
  faCircleCheck,
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';

import { Badge, CardItem } from 'components';
import { useSCExplorerContext } from 'contexts';
import { withStyles } from 'hocs/withStyles';
import { useGetTransaction, useUpdateDeployedContractDetails } from 'hooks';
import {
  MvxCopyButton,
  MvxTrim,
  TransactionServerStatusesEnum,
  isContract,
  DRWA_DENIAL_LABELS,
  DrwaDetails,
  DrwaStatus,
  getDrwaStatusLabel,
  parseDrwaDetails
} from 'lib';
import { Address, TransactionEvent } from 'lib/sdkCore';
import { TransactionPanelUIType, TransactionEventIdentifierEnum } from 'types';

const getDrwaBadgeClass = (status: DrwaStatus, styles: any) => {
  switch (status) {
    case 'cleared':
      return styles?.transactionPanelDrwaBadgeCleared;
    case 'restricted':
      return styles?.transactionPanelDrwaBadgeRestricted;
    default:
      return styles?.transactionPanelDrwaBadgeUnverified;
  }
};

export const TransactionPanelComponent = ({
  onClose,
  status,
  transactions,
  panelDescription,
  panelErrorDescription,
  globalStyles,
  styles
}: TransactionPanelUIType) => {
  const { customClassNames, icons } = useSCExplorerContext();
  const { loadIcon = faCircleNotch } = icons ?? {};

  const getTransaction = useGetTransaction();
  const { updateDeployedContractDetails, isContractAddressCheckLoading } =
    useUpdateDeployedContractDetails();

  const [isTxStatusLoading, setIsTxStatusLoading] = useState(false);
  const [deployedContractAddress, setDeployedContractAddress] = useState('');
  const [drwaDetails, setDrwaDetails] = useState<DrwaDetails | null>(null);

  // TODO - interpret Tx tvents
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [transactionEvents, setTransactionEvents] =
    useState<TransactionEvent[]>();

  const getTransactionDetails = async () => {
    if (status) {
      setIsTxStatusLoading(true);
    }
    if (
      status === TransactionServerStatusesEnum.success &&
      transactions &&
      transactions.length > 0
    ) {
      const { hash } = transactions[0];
      if (hash) {
        const txResult = await getTransaction({ hash });
        if (txResult?.transaction) {
          const { transaction, raw } = txResult;
          const transactionEvents = transaction?.logs?.events;
          if (transactionEvents) {
            setTransactionEvents(transactionEvents);
            const scDeployEvent = transactionEvents.find(
              (event) =>
                event?.identifier === TransactionEventIdentifierEnum.SCDeploy
            );

            const deployAddress = scDeployEvent?.address?.toBech32();
            if (deployAddress && isContract(deployAddress)) {
              setDeployedContractAddress(deployAddress);
              await updateDeployedContractDetails({
                address: deployAddress
              });
              setIsTxStatusLoading(false);
              return;
            }

            const topicAddress = scDeployEvent?.topics?.[0];
            if (topicAddress) {
              const formattedTopicAddress = new Address(
                Buffer.from(topicAddress).toString('hex')
              ).toBech32();
              if (isContract(formattedTopicAddress)) {
                setDeployedContractAddress(formattedTopicAddress);
                await updateDeployedContractDetails({
                  address: formattedTopicAddress
                });
              }
            }
          }

          setDrwaDetails(parseDrwaDetails(raw));
        }
      }
    }
    setIsTxStatusLoading(false);
  };

  useEffect(() => {
    getTransactionDetails();
  }, [status, transactions]);

  const isLoading =
    isTxStatusLoading || isContractAddressCheckLoading || !status;
  const isFailed =
    status &&
    [
      TransactionServerStatusesEnum.fail,
      TransactionServerStatusesEnum.invalid,
      TransactionServerStatusesEnum.notExecuted,
      TransactionServerStatusesEnum.rewardReverted
    ].includes(status as TransactionServerStatusesEnum);

  return (
    <div className={classNames(styles?.transactionPanel)}>
      <div className={classNames(globalStyles?.formPanel)}>
        {status === TransactionServerStatusesEnum.success &&
        !(isTxStatusLoading || isContractAddressCheckLoading) ? (
          <FontAwesomeIcon
            icon={faCircleCheck}
            size='2x'
            className={classNames(
              globalStyles?.formPanelIcon,
              globalStyles?.formPanelIconSuccess
            )}
          />
        ) : isFailed ? (
          <FontAwesomeIcon
            icon={faTimes}
            size='2x'
            className={classNames(
              globalStyles?.formPanelIcon,
              globalStyles?.formPanelIconFail
            )}
          />
        ) : (
          <FontAwesomeIcon
            icon={loadIcon}
            size='2x'
            className={classNames(
              'fa-spin',
              'fast-spin',
              globalStyles?.formPanelIcon,
              globalStyles?.formPanelIconLoading
            )}
          />
        )}
        {!isLoading &&
          (status === TransactionServerStatusesEnum.success ||
            isFailed ||
            deployedContractAddress) && (
            <div className={classNames(globalStyles?.formPanelText)}>
              {status === TransactionServerStatusesEnum.success
                ? panelDescription
                : ''}
              {isFailed ? panelErrorDescription : ''}
              {deployedContractAddress && (
                <div
                  className={classNames(
                    globalStyles?.cardContainer,
                    globalStyles?.cardItemContainer,
                    customClassNames?.cardItemContainerClassName,
                    styles?.transactionPanelCardContainer
                  )}
                >
                  <CardItem title='Contract Address' icon={faCogs}>
                    <MvxTrim text={deployedContractAddress} />
                    <MvxCopyButton text={deployedContractAddress} />
                  </CardItem>
                </div>
              )}
              {drwaDetails && (
                <div
                  className={classNames(
                    globalStyles?.cardContainer,
                    globalStyles?.cardItemContainer,
                    customClassNames?.cardItemContainerClassName,
                    styles?.transactionPanelCardContainer,
                    styles?.transactionPanelDrwaContainer
                  )}
                >
                  <CardItem title='DRWA Compliance'>
                    <div className={classNames(styles?.transactionPanelDrwa)}>
                      <Badge
                        badgeValue={getDrwaStatusLabel(drwaDetails.status)}
                        className={classNames(
                          styles?.transactionPanelDrwaBadge,
                          getDrwaBadgeClass(drwaDetails.status, styles)
                        )}
                      />
                      {drwaDetails.status === 'restricted' && (
                        <div className={classNames(styles?.transactionPanelDrwaReason)}>
                          <span className={classNames(styles?.transactionPanelDrwaReasonLabel)}>
                            Reason:
                          </span>
                          <span className={classNames(styles?.transactionPanelDrwaReasonValue)}>
                            {drwaDetails.denialCode ?? 'Unknown DRWA denial'}
                            {drwaDetails.denialCode &&
                              DRWA_DENIAL_LABELS[drwaDetails.denialCode] && (
                                <span className={classNames(styles?.transactionPanelDrwaReasonHint)}>
                                  {' '}
                                  ({DRWA_DENIAL_LABELS[drwaDetails.denialCode]})
                                </span>
                              )}
                          </span>
                        </div>
                      )}
                      {drwaDetails.isMismatch && (
                        <div className={classNames(styles?.transactionPanelDrwaWarning)}>
                          Mismatch: DRWA denial without regulated token flag
                        </div>
                      )}
                      <div className={classNames(styles?.transactionPanelDrwaFootnote)}>
                        Compliance status reflects on-chain DRWA signals only. It is not legal advice.
                      </div>
                    </div>
                  </CardItem>
                </div>
              )}
            </div>
          )}
      </div>
      <button
        className={classNames(
          globalStyles?.button,
          globalStyles?.buttonPrimary,
          globalStyles?.buttonAction,
          customClassNames?.buttonClassName,
          customClassNames?.buttonPrimaryClassName,
          styles?.transactionPanelButton
        )}
        type='button'
        onClick={onClose}
      >
        Close
      </button>
    </div>
  );
};

export const TransactionPanel = withStyles(TransactionPanelComponent, {
  ssrStyles: () => import('components/TransactionPanel/styles.module.scss'),
  clientStyles: () =>
    require('components/TransactionPanel/styles.module.scss').default
});
