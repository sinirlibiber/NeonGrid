// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract NeonGrid {

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);
    event Minted(address indexed to, uint256 indexed tokenId);
    event Listed(uint256 indexed tokenId, uint256 price);
    event Unlisted(uint256 indexed tokenId);
    event Sold(uint256 indexed tokenId, address indexed buyer, uint256 price);

    string public name = "NeonGrid";
    string public symbol = "NGRD";
    string public baseURI = "https://neongrid.xyz/metadata/";

    address public owner;
    bool public mintPaused = false;

    uint256 public totalSupply;
    uint256 public constant MAX_SUPPLY = 10000;
    uint256 public constant MAX_PER_WALLET = 20;
    uint256 public royaltyBps = 500;

    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => address) private _tokenApprovals;
    mapping(address => mapping(address => bool)) private _operatorApprovals;
    mapping(address => uint256) public mintedPerWallet;
    mapping(uint256 => address) public originalMinter;

    struct Listing {
        uint256 price;
        address seller;
    }
    mapping(uint256 => Listing) public listings;

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier notPaused() {
        require(!mintPaused, "Mint paused");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function mint(address to) external notPaused returns (uint256) {
        require(totalSupply < MAX_SUPPLY, "Max supply reached");
        require(mintedPerWallet[to] < MAX_PER_WALLET, "Max per wallet reached");
        totalSupply++;
        uint256 tokenId = totalSupply;
        _owners[tokenId] = to;
        _balances[to]++;
        mintedPerWallet[to]++;
        originalMinter[tokenId] = to;
        emit Transfer(address(0), to, tokenId);
        emit Minted(to, tokenId);
        return tokenId;
    }

    function adminMint(address to, uint256 amount) external onlyOwner {
        require(totalSupply + amount <= MAX_SUPPLY, "Exceeds max supply");
        for (uint256 i = 0; i < amount; i++) {
            totalSupply++;
            uint256 tokenId = totalSupply;
            _owners[tokenId] = to;
            _balances[to]++;
            originalMinter[tokenId] = to;
            emit Transfer(address(0), to, tokenId);
        }
    }

    function balanceOf(address _owner) external view returns (uint256) {
        require(_owner != address(0), "Zero address");
        return _balances[_owner];
    }

    function ownerOf(uint256 tokenId) public view returns (address) {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "Token not minted");
        return tokenOwner;
    }

    function approve(address to, uint256 tokenId) external {
        address tokenOwner = ownerOf(tokenId);
        require(msg.sender == tokenOwner || isApprovedForAll(tokenOwner, msg.sender), "Not authorized");
        _tokenApprovals[tokenId] = to;
        emit Approval(tokenOwner, to, tokenId);
    }

    function getApproved(uint256 tokenId) public view returns (address) {
        require(_owners[tokenId] != address(0), "Token not minted");
        return _tokenApprovals[tokenId];
    }

    function setApprovalForAll(address operator, bool approved) external {
        _operatorApprovals[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function isApprovedForAll(address _owner, address operator) public view returns (bool) {
        return _operatorApprovals[_owner][operator];
    }

    function transferFrom(address from, address to, uint256 tokenId) public {
        require(_isApprovedOrOwner(msg.sender, tokenId), "Not authorized");
        require(listings[tokenId].price == 0, "Token is listed");
        _transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        transferFrom(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory) public {
        transferFrom(from, to, tokenId);
    }

    function _transfer(address from, address to, uint256 tokenId) internal {
        require(ownerOf(tokenId) == from, "Wrong owner");
        require(to != address(0), "Zero address");
        delete _tokenApprovals[tokenId];
        _balances[from]--;
        _balances[to]++;
        _owners[tokenId] = to;
        emit Transfer(from, to, tokenId);
    }

    function _isApprovedOrOwner(address spender, uint256 tokenId) internal view returns (bool) {
        address tokenOwner = ownerOf(tokenId);
        return (spender == tokenOwner || getApproved(tokenId) == spender || isApprovedForAll(tokenOwner, spender));
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(_owners[tokenId] != address(0), "Token not minted");
        return string(abi.encodePacked(baseURI, _toString(tokenId), ".json"));
    }

    function listNFT(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "Not owner");
        require(listings[tokenId].price == 0, "Already listed");
        require(price > 0, "Price must be > 0");
        listings[tokenId] = Listing({price: price, seller: msg.sender});
        emit Listed(tokenId, price);
    }

    function unlistNFT(uint256 tokenId) external {
        require(listings[tokenId].seller == msg.sender, "Not seller");
        delete listings[tokenId];
        emit Unlisted(tokenId);
    }

    function buyNFT(uint256 tokenId) external payable {
        Listing memory listing = listings[tokenId];
        require(listing.price > 0, "Not listed");
        require(msg.value >= listing.price, "Insufficient ETH");
        require(msg.sender != listing.seller, "Cannot buy own NFT");
        uint256 royalty = (listing.price * royaltyBps) / 10000;
        uint256 sellerCut = listing.price - royalty;
        delete listings[tokenId];
        _transfer(listing.seller, msg.sender, tokenId);
        (bool r1,) = payable(originalMinter[tokenId]).call{value: royalty}("");
        (bool r2,) = payable(listing.seller).call{value: sellerCut}("");
        require(r1 && r2, "Transfer failed");
        if (msg.value > listing.price) {
            (bool r3,) = payable(msg.sender).call{value: msg.value - listing.price}("");
            require(r3, "Refund failed");
        }
        emit Sold(tokenId, msg.sender, listing.price);
    }

    function royaltyInfo(uint256 tokenId, uint256 salePrice) external view returns (address, uint256) {
        return (originalMinter[tokenId], (salePrice * royaltyBps) / 10000);
    }

    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x80ac58cd || interfaceId == 0x5b5e139f || interfaceId == 0x2a55205a || interfaceId == 0x01ffc9a7;
    }

    function remaining() external view returns (uint256) {
        return MAX_SUPPLY - totalSupply;
    }

    function setBaseURI(string memory _newURI) external onlyOwner {
        baseURI = _newURI;
    }

    function setMintPaused(bool _paused) external onlyOwner {
        mintPaused = _paused;
    }

    function setRoyaltyBps(uint256 _bps) external onlyOwner {
        require(_bps <= 1000, "Max 10%");
        royaltyBps = _bps;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        owner = newOwner;
    }

    function withdraw() external onlyOwner {
        (bool ok,) = payable(owner).call{value: address(this).balance}("");
        require(ok, "Withdraw failed");
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) { digits++; temp /= 10; }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits--;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
}
