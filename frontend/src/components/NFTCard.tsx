import { ethers } from 'ethers';

interface Props {
  tokenId: number;
  name: string;
  image: string;
  owner?: string;
  price?: bigint;
  isListed?: boolean;
  onBuy?: () => void;
}

export default function NFTCard({ tokenId, name, image, owner, price, isListed, onBuy }: Props) {
  return (
    <div className="nft-card overflow-hidden group">
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-ng-green/5 to-ng-blue/5">
        <img src={image} alt={name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-ng-bg/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="absolute top-2 left-2">
          <span className="tag tag-dim">#{tokenId}</span>
        </div>
        {isListed && (
          <div className="absolute top-2 right-2">
            <span className="tag tag-red">LISTED</span>
          </div>
        )}
      </div>
      <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
        <p className="font-mono text-xs text-ng font-medium truncate">{name}</p>
        {owner && <p className="font-mono text-xs text-ng-muted mt-0.5 truncate">{owner.slice(0,8)}...{owner.slice(-4)}</p>}
        {isListed && price ? (
          <div className="flex items-center justify-between mt-2">
            <span className="font-mono text-xs text-ng-green">{ethers.formatEther(price)} ETH</span>
            {onBuy && (
              <button onClick={onBuy} className="font-mono text-xs text-ng-bg bg-ng-green px-2 py-0.5 hover:bg-white transition-colors">BUY</button>
            )}
          </div>
        ) : (
          <p className="font-mono text-xs text-ng-muted mt-1">NOT LISTED</p>
        )}
      </div>
    </div>
  );
}
