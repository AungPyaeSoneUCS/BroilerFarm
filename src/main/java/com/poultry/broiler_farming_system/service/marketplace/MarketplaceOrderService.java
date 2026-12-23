package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.BuyerOrderBadgeResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOfferOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.MarketplaceOrderResponse;
import com.poultry.broiler_farming_system.dto.marketplace.RejectOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SellerOrderBadgeResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Buyer orders placed against Sellers' sell posts.
 *
 * <p>Role split matches the rest of the marketplace (see SecurityConfig):
 * Buyers are AccountType.GUEST and are the only accounts that may
 * {@link #placeOrder}; Sellers are AccountType.FARMER and are the only
 * accounts with orders to accept or reject. Every seller-side method
 * re-checks ownership in the service rather than relying on the URL space,
 * because these are cross-user records -- the seller's id always comes from
 * the caller's principal, never from client input.
 */
public interface MarketplaceOrderService {

    MarketplaceOrderResponse placeOrder(Long buyerId, CreateOrderRequest request, List<MultipartFile> paymentSlipImages);

    /**
     * The other route to an order: the buyer accepts a farmer's offer on their
     * own demand post and pays for it in the same transaction. Accepting and
     * paying are one call on purpose -- see the implementation's javadoc for
     * why splitting them would strand the demand post.
     */
    MarketplaceOrderResponse placeOrderFromOffer(Long buyerId, CreateOfferOrderRequest request,
                                                 List<MultipartFile> paymentSlipImages);

    List<MarketplaceOrderResponse> listForSeller(Long sellerId);

    List<MarketplaceOrderResponse> listForBuyer(Long buyerId);

    MarketplaceOrderResponse getForParticipant(Long userId, Long orderId);

    /**
     * Accepts the order: deducts {@code quantity} birds from the sell post's
     * remaining stock, which is what makes a sold-out post drop off the public
     * feed (SalesPostServiceImpl.listPosts filters quantity &gt; 0).
     */
    MarketplaceOrderResponse accept(Long sellerId, Long orderId);

    MarketplaceOrderResponse reject(Long sellerId, Long orderId, RejectOrderRequest request);

    SellerOrderBadgeResponse sellerBadge(Long sellerId);

    void markAllSeen(Long sellerId);

    /** Unread accept/reject answers for the buyer's sidebar badge. */
    BuyerOrderBadgeResponse buyerBadge(Long buyerId);

    /** Called when the buyer opens their Order History -- clears the badge. */
    void markAllResponsesSeen(Long buyerId);
}
